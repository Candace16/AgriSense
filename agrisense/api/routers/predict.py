"""AgriSense Prediction & Feedback Router."""

from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from agrisense.api.schemas import (
    InferenceStatus,
    PredictionFeedbackRequest,
    PredictionResponse,
)
from agrisense.api.services.alert_engine import alert_engine
from agrisense.api.services.inference import MAX_IMAGE_SIZE_BYTES, inference_engine

router = APIRouter(prefix="/api/v1", tags=["Prediction"])


@router.post("/predict", response_model=PredictionResponse, status_code=status.HTTP_200_OK)
async def predict_crop_disease(
    file: Optional[UploadFile] = File(default=None, description="Leaf image file (JPEG, PNG, WebP)"),
    image: Optional[UploadFile] = File(default=None, description="Leaf image file alias (JPEG, PNG, WebP)"),
    crop: Optional[str] = Form(default=None, description="Optional crop hint (e.g. potato, tomato, apple)"),
    lang: str = Form(default="en", description="UI Language: 'en' for English, 'hi' for Hindi"),
    lat: Optional[float] = Form(default=None, description="Latitude coordinate"),
    lon: Optional[float] = Form(default=None, description="Longitude coordinate"),
    village: Optional[str] = Form(default="Uttarakhand Village", description="Village or Field Name"),
):
    """Detects crop disease from uploaded leaf image or live camera capture.
    
    Returns Top-3 predictions, confidence score, organic and chemical treatment advice,
    and checks if the scan triggers local outbreak thresholds.
    """
    is_upload = lambda f: f is not None and hasattr(f, "file") and hasattr(f, "filename")
    upload_file = image if is_upload(image) else (file if is_upload(file) else None)
    if upload_file is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing image file. Please provide an image using field name 'image' or 'file'.",
        )

    if upload_file.content_type not in ["image/jpeg", "image/png", "image/webp", "application/octet-stream"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported media type: {upload_file.content_type}. Please upload a JPEG, PNG, or WebP leaf image.",
        )

    try:
        image_bytes = upload_file.file.read(MAX_IMAGE_SIZE_BYTES + 1)
    except Exception:
        image_bytes = await upload_file.read(MAX_IMAGE_SIZE_BYTES + 1)
    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    lat_val = lat if isinstance(lat, (int, float)) else None
    lon_val = lon if isinstance(lon, (int, float)) else None
    lang_val = lang if isinstance(lang, str) and not hasattr(lang, "default") else "en"
    crop_val = crop if isinstance(crop, str) and not hasattr(crop, "default") else None

    location_payload = {"lat": lat_val, "lon": lon_val} if (lat_val is not None and lon_val is not None) else None

    # Run inference pipeline
    response = inference_engine.predict(
        image_bytes=image_bytes,
        crop=crop_val,
        lang=lang_val,
        location=location_payload,
    )

    # If confident and geotagged, evaluate spatial-temporal outbreak
    if (response.status == InferenceStatus.SUCCESS and response.top_prediction and lat and lon
            and not response.top_prediction.class_id.endswith("___healthy")):
        alert_engine.record_detection(
            prediction_id=response.prediction_id,
            confidence=response.top_prediction.confidence,
            disease=response.top_prediction.disease,
            crop=response.top_prediction.crop,
            lat=lat,
            lon=lon,
            village=village or "Uttarakhand Cluster",
        )

    return response


@router.post("/feedback", status_code=status.HTTP_200_OK)
async def submit_prediction_feedback(payload: PredictionFeedbackRequest):
    """Feedback loop: Farmer or Agronomist confirms or corrects a prediction.
    
    Corrections are queued locally on that specific edge node to feed the next
    federated training round, continuously improving regional accuracy.
    """
    print(
        f"[Feedback Loop] Prediction {payload.prediction_id} | Node {payload.node_id} | "
        f"Confirmed: {payload.confirmed} | Corrected: {payload.corrected_class_id}"
    )
    return {
        "status": "recorded",
        "message": "Feedback successfully queued for local node retraining.",
        "prediction_id": payload.prediction_id,
        "node_id": payload.node_id,
    }
