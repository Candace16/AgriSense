"""Serve predictions from one explicitly configured, verified Keras release."""
import logging
from dataclasses import dataclass
from hashlib import sha256
import json
import os
from pathlib import Path
import time
import uuid

import numpy as np

try:
    import tensorflow as tf
except ImportError:
    tf = None

from agrisense.api.schemas import InferenceStatus, PredictionClassResult, PredictionResponse
from agrisense.api.services.knowledge import knowledge_service
from agrisense.model.image_input import ImageSizeOutsideLimits, decode_rgb
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.model.release import (
    CONFIDENCE_THRESHOLD, MANIFEST, RELEASE_ENV, TOP_TWO_MARGIN, verify_keras_model, verify_release,
)

logger = logging.getLogger(__name__)
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024
MIN_IMAGE_SIDE = 8
MAX_SOURCE_PIXELS = 16_000_000
IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "MPO"}
CROP_ALIASES = {
    prefix.casefold(): prefix for prefix in {label.split("___")[0] for label in PLANT_VILLAGE_CLASSES}
}
CROP_ALIASES.update({
    "cherry": "Cherry_(including_sour)", "cherry (including sour)": "Cherry_(including_sour)",
    "corn": "Corn_(maize)", "maize": "Corn_(maize)", "corn (maize)": "Corn_(maize)",
    "pepper": "Pepper,_bell", "bell pepper": "Pepper,_bell", "pepper, bell": "Pepper,_bell",
})


@dataclass(frozen=True)
class ClassSupport:
    image_count: int
    verified: bool


def load_class_support(directory):
    """Use exactly the approved metadata bytes from the configured release."""
    def verified_json(member):
        spec = MANIFEST[member]
        data = (directory / spec["file"]).read_bytes()
        if sha256(data).hexdigest() != spec["sha256"]:
            raise ValueError(f"Changed release metadata: {member}")
        return json.loads(data)

    labels = verified_json("labels")["class_names_by_index"]
    report = verified_json("metrics")
    rows = report["per_class"]
    if (labels != PLANT_VILLAGE_CLASSES or report["confusion_class_names_by_index"] != labels
            or set(rows) != set(labels)):
        raise ValueError("Validation taxonomy differs from the release labels")
    support = {}
    for index, label in enumerate(labels):
        row = rows[label]
        if row["class_index"] != index:
            raise ValueError(f"Wrong validation index for {label}")
        count = row["image_support"]
        verified = count > 0 and row["verified_group_support"] > 0 and row["status"] == "validated"
        support[label] = ClassSupport(count, verified)
    return support


def decide_prediction(output, support, crop):
    """Validate the distribution, rank once, then authorize or block the winner."""
    if output.shape != (1, len(PLANT_VILLAGE_CLASSES)) or output.dtype.kind != "f":
        raise ValueError("Expected a single 38-class floating-point output")
    scores = output[0].astype(np.float64)
    if (not np.isfinite(scores).all() or (scores < 0).any() or (scores > 1).any()
            or not np.isclose(scores.sum(), 1.0, rtol=0, atol=1e-4)):
        raise ValueError("Invalid probability distribution")
    indices = np.argsort(-scores, kind="stable")[:3]
    ranked = [(PLANT_VILLAGE_CLASSES[i], float(scores[i])) for i in indices]
    winner, confidence = ranked[0]
    if confidence < CONFIDENCE_THRESHOLD or confidence - ranked[1][1] < TOP_TWO_MARGIN:
        return InferenceStatus.UNCERTAIN_RETAKE, ranked
    if not support[winner].verified:
        return InferenceStatus.INSUFFICIENT_VALIDATION_SUPPORT, ranked
    if crop and winner.split("___")[0] != crop:
        return InferenceStatus.CROP_MISMATCH, ranked
    return InferenceStatus.SUCCESS, ranked


class AgriSenseInferenceEngine:
    def __init__(self, release_path=None):
        self.release_path = release_path
        self._model = None
        self._support = {}
        self.load_status = "not_configured"
        if release_path is not None:
            self.reload()

    @property
    def is_model_loaded(self):
        return self._model is not None

    @property
    def active_runtime(self):
        return "verified_keras" if self.is_model_loaded else "none"

    def readiness(self):
        return {
            "model_loaded": self.is_model_loaded,
            "active_runtime": self.active_runtime,
            "release_id": MANIFEST["release_id"] if self.is_model_loaded else None,
            "model_status": self.load_status,
        }

    def reload(self):
        """Load the configured path on startup and fail closed on verification errors."""
        self._model = None
        self._support = {}
        configured = self.release_path if self.release_path is not None else os.getenv(RELEASE_ENV)
        if not configured:
            self.load_status = "not_configured"
            return
        if tf is None:
            self.load_status = "runtime_unavailable"
            return
        try:
            model_path = verify_release(Path(configured))
            support = load_class_support(model_path.parent)
            model = tf.keras.models.load_model(model_path, compile=False, safe_mode=True)
            verify_keras_model(model)
        except Exception as error:
            logger.warning("Keras release rejected (%s): %s", type(error).__name__, error)
            self.load_status = "release_rejected"
            return
        self._support = support
        self._model = model
        self.load_status = "ready"

    def preprocess_image(self, image_bytes):
        if not image_bytes:
            return np.empty(0), "Empty image file provided."
        if len(image_bytes) > MAX_IMAGE_SIZE_BYTES:
            return np.empty(0), "Image file exceeds maximum allowable size (10 MB)."
        try:
            pixels = decode_rgb(image_bytes, allowed_formats=IMAGE_FORMATS,
                                min_side=MIN_IMAGE_SIDE, max_pixels=MAX_SOURCE_PIXELS)
            return pixels[np.newaxis, ...], None
        except ImageSizeOutsideLimits:
            raise
        except Exception:
            return np.empty(0), "Unreadable image. Please upload a valid JPEG, PNG, or WebP."

    def _run_raw_inference(self, img_batch):
        return np.asarray(self._model(img_batch, training=False))

    def predict(self, image_bytes, crop=None, lang="en", location=None):
        start = time.perf_counter()
        prediction_id = f"pred-{uuid.uuid4().hex[:10]}"

        def response(status, message, ranked=(), treatment=None):
            return PredictionResponse(
                typical_symptoms=knowledge_service.typical_symptoms(ranked[0].class_id, lang)
                if status == InferenceStatus.SUCCESS and ranked and not ranked[0].class_id.endswith("___healthy") else None,
                prediction_id=prediction_id, status=status, guidance_message=message,
                top_prediction=ranked[0] if ranked else None, top_3=list(ranked),
                is_confident=status == InferenceStatus.SUCCESS,
                confidence_threshold_applied=CONFIDENCE_THRESHOLD,
                treatment=treatment, latency_ms=round((time.perf_counter() - start) * 1000, 2),
                location=location,
            )

        unavailable = (
            "प्रशिक्षित मॉडल अनुपलब्ध है। कृपया बाद में पुनः प्रयास करें।"
            if lang == "hi" else "The verified model is unavailable. Please try again later."
        )
        if not self.is_model_loaded:
            return response(InferenceStatus.MODEL_UNAVAILABLE, unavailable)

        hint = (crop or "").strip().casefold()
        canonical_crop = CROP_ALIASES.get(hint)
        if hint and canonical_crop is None:
            message = (
                "यह फसल समर्थित नहीं है। कृपया समर्थित फसल चुनें।"
                if lang == "hi" else "Unsupported crop. Please choose a supported crop."
            )
            return response(InferenceStatus.UNSUPPORTED_CROP, message)

        try:
            img_batch, error = self.preprocess_image(image_bytes)
        except ImageSizeOutsideLimits:
            message = ("फ़ोटो का आकार समर्थित सीमा से बाहर है। दूसरी फ़ोटो चुनें या आकार बदलें।"
                       if lang == "hi" else "Photo dimensions are outside the supported limits. Resize it or choose another photo.")
            return response(InferenceStatus.IMAGE_QUALITY_RETAKE, message)
        if error is not None:
            message = "फ़ोटो पढ़ने में असमर्थ। मान्य JPEG, PNG या WebP अपलोड करें।" if lang == "hi" else error
            return response(InferenceStatus.INVALID_IMAGE, message)

        pixels = img_batch[0]
        if np.all(pixels == pixels[0, 0]):
            message = ("फ़ोटो में कोई दृश्य विवरण नहीं है। पत्ती की साफ़ फ़ोटो दोबारा लें।"
                       if lang == "hi" else "The resized photo has no visible detail. Retake a clear photo of the leaf.")
            return response(InferenceStatus.IMAGE_QUALITY_RETAKE, message)

        try:
            output = self._run_raw_inference(img_batch)
            decision, candidates = decide_prediction(output, self._support, canonical_crop)
            if decision == InferenceStatus.SUCCESS:
                mirrored = self._run_raw_inference(np.flip(img_batch, axis=2))
                confirmation, second_view = decide_prediction(mirrored, self._support, canonical_crop)
                if confirmation != InferenceStatus.SUCCESS or second_view[0][0] != candidates[0][0]:
                    decision = InferenceStatus.UNCERTAIN_RETAKE
        except Exception as error:
            logger.warning("Keras inference rejected (%s): %s", type(error).__name__, error)
            return response(InferenceStatus.MODEL_UNAVAILABLE, unavailable)

        ranked = []
        for class_id, score in candidates:
            names = knowledge_service.get_localized_names(class_id, lang=lang)
            ranked.append(PredictionClassResult(class_id=class_id, **names, confidence=score))

        top = ranked[0]
        if decision == InferenceStatus.UNCERTAIN_RETAKE:
            message = (
                "पहचान अनिश्चित है। अच्छी रोशनी में पत्ती की फ़ोटो दोबारा लें।"
                if lang == "hi" else "Uncertain prediction. Retake the leaf photo in clear light."
            )
            return response(InferenceStatus.UNCERTAIN_RETAKE, message, ranked)

        if decision == InferenceStatus.INSUFFICIENT_VALIDATION_SUPPORT:
            message = ("इस वर्ग के लिए अलग रखे गए सत्यापन डेटा में सत्यापित समर्थन नहीं है।"
                       if lang == "hi" else "This class has no verified held-out validation support.")
            return response(decision, message, ranked)
        if decision == InferenceStatus.CROP_MISMATCH:
            message = ("चुनी गई फसल और मॉडल की सबसे संभावित फसल अलग हैं। फसल और फ़ोटो जाँचें।"
                       if lang == "hi" else "The selected crop differs from the model’s top candidate. Check the crop and photo.")
            return response(decision, message, ranked)

        if top.class_id.endswith("___healthy"):
            message = (
                "मॉडल का सबसे संभावित परिणाम स्वस्थ पत्ती है।"
                if lang == "hi" else "The model's top result is a healthy leaf."
            )
            return response(InferenceStatus.SUCCESS, message, ranked)

        treatment = knowledge_service.get_treatment(top.class_id, lang=lang)
        if treatment:
            message = (
                "संभावित रोग: " + top.disease + "। नीचे उपलब्ध मार्गदर्शन देखें।"
                if lang == "hi" else f"Possible disease: {top.disease}. See the available guidance below."
            )
        else:
            message = (
                "संभावित रोग: " + top.disease + "। उपचार मार्गदर्शन उपलब्ध नहीं है।"
                if lang == "hi" else f"Possible disease: {top.disease}. Treatment guidance is unavailable."
            )
        return response(InferenceStatus.SUCCESS, message, ranked, treatment)


inference_engine = AgriSenseInferenceEngine()
