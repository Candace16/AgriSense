"""Measured validation metrics for the verified serving release."""
import json
import os
from pathlib import Path

from fastapi import APIRouter, HTTPException
from agrisense.api.schemas import ModelHealthMetrics
from agrisense.api.services.inference import inference_engine
from agrisense.model.release import MANIFEST, RELEASE_ENV, verify_hash

router = APIRouter(prefix="/api/v1/model", tags=["Model Health Diagnostics"])


@router.get("/health", response_model=ModelHealthMetrics)
async def get_model_health_diagnostics():
    directory = inference_engine.release_path or os.getenv(RELEASE_ENV)
    if not directory or not inference_engine.is_model_loaded:
        raise HTTPException(503, "Model validation metrics unavailable.")
    spec = MANIFEST["metrics"]
    path = Path(directory) / spec["file"]
    try:
        verify_hash(path, spec["sha256"])
        report = json.loads(path.read_bytes())
    except (OSError, ValueError):
        raise HTTPException(503, "Model validation metrics unavailable.") from None
    return ModelHealthMetrics(
        overall={"partition": "validation", "top1_accuracy": report["accuracy"],
                 "top3_accuracy": report["top3_accuracy"], "macro_f1": report["macro_f1"],
                 "total_evaluated_samples": report["image_support"]},
        latency_ms={}, per_class_summary=report["per_class"],
    )
