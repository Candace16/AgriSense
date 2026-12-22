"""In-process evaluation harness. No HTTP route, persistence or notification dispatch."""
from dataclasses import dataclass

from agrisense.api.services.inference import CROP_ALIASES, decide_prediction
from .detector import Detector, Result


@dataclass(frozen=True)
class Outcome:
    status: str
    semantic: Result | None = None
    ranked: tuple = ()


def assess(data, crop, detector, engine):
    """Run the offline chain with an explicit pilot crop and a verified inference engine."""
    try:
        semantic = (detector if detector is not None else Detector()).assess(data)
        if not isinstance(semantic, Result):
            return Outcome("detector_error")
        if semantic.decision != "leaf":
            return Outcome(semantic.decision, semantic)
        crop_name = CROP_ALIASES.get((crop or "").strip().casefold())
        if crop_name not in {"Apple", "Tomato"}:
            return Outcome("unsupported_crop", semantic)
        if not engine.is_model_loaded:
            return Outcome("model_unavailable", semantic)
        batch, error = engine.preprocess_image(data)
        if error:
            return Outcome("invalid_image", semantic)
        status, ranked = decide_prediction(engine._run_raw_inference(batch), engine._support, crop_name)
        return Outcome(status.value, semantic, tuple(ranked))
    except Exception:
        return Outcome("staging_error")
