"""AgriSense Pydantic Schemas for Request/Response Validation."""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class LanguageEnum(str, Enum):
    EN = "en"
    HI = "hi"


class UserRole(str, Enum):
    FARMER = "farmer"
    AGRONOMIST = "agronomist"
    ADMIN = "admin"


class TreatmentOption(BaseModel):
    name: str
    dosage: str
    timing: str
    precautions: str


class TreatmentDetail(BaseModel):
    organic: TreatmentOption
    chemical: TreatmentOption


class PredictionClassResult(BaseModel):
    class_id: str
    crop: str
    disease: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class InferenceStatus(str, Enum):
    SUCCESS = "success"
    UNCERTAIN_RETAKE = "uncertain_retake"
    INSUFFICIENT_VALIDATION_SUPPORT = "insufficient_validation_support"
    CROP_MISMATCH = "crop_mismatch"
    INVALID_IMAGE = "invalid_image"
    IMAGE_QUALITY_RETAKE = "image_quality_retake"
    MODEL_UNAVAILABLE = "model_unavailable"
    UNSUPPORTED_CROP = "unsupported_crop"


class PredictionResponse(BaseModel):
    typical_symptoms: Optional[str] = None
    prediction_id: str
    status: InferenceStatus
    top_prediction: Optional[PredictionClassResult] = None
    top_3: List[PredictionClassResult] = []
    is_confident: bool
    confidence_threshold_applied: float
    guidance_message: str
    treatment: Optional[TreatmentDetail] = None
    latency_ms: float
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    location: Optional[Dict[str, float]] = None  # {"lat": float, "lon": float}


class PredictionFeedbackRequest(BaseModel):
    prediction_id: str
    confirmed: bool
    corrected_class_id: Optional[str] = None
    node_id: int
    user_notes: Optional[str] = None


class EdgeNodeStatus(BaseModel):
    node_id: int
    name: str
    region: str
    status: str  # online, training, idle, offline
    round_number: int
    local_samples_count: int  # Only count shared, never raw images!
    accuracy: float
    last_weight_update: datetime


class OutbreakAlert(BaseModel):
    alert_id: str
    disease: str
    crop: str
    village: str
    cluster_radius_km: float
    detections_count: int
    severity: str
    timestamp: datetime
    message_en: str
    message_hi: str


class ModelHealthMetrics(BaseModel):
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    overall: Dict[str, Any]
    latency_ms: Dict[str, Any]
    per_class_summary: Optional[Dict[str, Any]] = None
