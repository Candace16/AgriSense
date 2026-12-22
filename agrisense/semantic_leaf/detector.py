"""Offline semantic leaf screen. No default weights, decision thresholds or API route."""
from dataclasses import dataclass
from hashlib import file_digest, sha256
from io import BytesIO
import json
from pathlib import Path
import re
from typing import Literal

import numpy as np
from PIL import Image


ARCHITECTURE = "mobilenetv2-035-gap-sigmoid-v1"
PREPROCESSING = "pillow-rgb-bilinear-160-minus1-plus1-v1"


def build_model(encoder_weights=None):
    """Build the independent graph, optionally loading a local training encoder."""
    from tensorflow import keras

    if encoder_weights is not None and not Path(encoder_weights).is_file():
        raise ValueError("Expected an existing local encoder weights file")
    encoder = keras.applications.MobileNetV2(input_shape=(160, 160, 3), alpha=0.35,
                                             weights=encoder_weights, include_top=False, pooling="avg")
    encoder.trainable = False
    score = keras.layers.Dense(1, activation="sigmoid", name="leaf_score")(encoder.output)
    return keras.Model(encoder.input, score, name="semantic_leaf_v1")


@dataclass(frozen=True)
class Result:
    decision: Literal["leaf", "non_leaf", "uncertain", "invalid_image"]
    confidence: float | None
    leaf_score: float | None
    model_version: str | None
    reason: str
    quality_checks_passed: tuple[str, ...]


@dataclass(frozen=True)
class Detector:
    model: object = None
    version: str | None = None
    reject_at: float | None = None
    accept_at: float | None = None

    def __post_init__(self):
        if self.model is not None and not (
            callable(self.model) and isinstance(self.version, str) and self.version.strip()
            and type(self.reject_at) in (float, int) and type(self.accept_at) in (float, int)
            and 0 <= self.reject_at < 0.5 < self.accept_at <= 1
        ):
            raise ValueError("Invalid detector configuration")

    @classmethod
    def load(cls, directory: Path, manifest_sha256: str):
        """Load only a caller-pinned offline bundle from read-only storage."""
        manifest = directory / "detector.json"
        weights = directory / "detector.weights.h5"
        if manifest.is_symlink() or weights.is_symlink():
            raise ValueError("Expected regular detector artifacts")
        data = manifest.read_bytes()
        if sha256(data).hexdigest() != manifest_sha256:
            raise ValueError("Unapproved detector manifest")
        spec = json.loads(data)
        fields = {"architecture", "preprocessing", "model_version", "weights_sha256",
                  "reject_at", "accept_at", "calibration_manifest_sha256"}
        if (not isinstance(spec, dict) or spec.keys() != fields or spec["architecture"] != ARCHITECTURE
                or spec["preprocessing"] != PREPROCESSING
                or not isinstance(spec["calibration_manifest_sha256"], str)
                or not re.fullmatch("[0-9a-f]{64}", spec["calibration_manifest_sha256"])):
            raise ValueError("Invalid detector manifest")
        with weights.open("rb") as stream:
            if file_digest(stream, "sha256").hexdigest() != spec["weights_sha256"]:
                raise ValueError("Unapproved detector weights")
        model = build_model()
        candidate = cls(model, spec["model_version"], spec["reject_at"], spec["accept_at"])
        model.load_weights(weights)
        return candidate

    @staticmethod
    def preprocess(data: bytes):
        checks = []

        if not data or len(data) > 10 * 1024 * 1024:
            return None, "byte_size", tuple(checks)
        checks.append("byte_size")
        try:
            with Image.open(BytesIO(data)) as image:
                if image.format not in {"JPEG", "MPO", "PNG", "WEBP"}:
                    return None, "format", tuple(checks)
                checks.append("format")
                if min(image.size) < 8 or image.width * image.height > 16_000_000:
                    return None, "dimensions", tuple(checks)
                checks.append("dimensions")
                rgb = image.convert("RGB").resize((160, 160), Image.Resampling.BILINEAR)
                pixels = np.asarray(rgb, dtype=np.float32)
        except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
            return None, "decode", tuple(checks)
        checks.append("decode")
        if np.all(pixels == pixels[0, 0]):
            return None, "uniform", tuple(checks)
        checks.append("spatial_variation")
        return (pixels[None, ...] / np.float32(127.5)) - np.float32(1), None, tuple(checks)

    def assess(self, data: bytes) -> Result:
        batch, error, checks = self.preprocess(data)

        def result(decision, reason, score=None):
            confidence = None if score is None else max(score, 1 - score)
            return Result(decision, confidence, score, self.version, reason, checks)

        if error:
            return result("invalid_image", error)
        if self.model is None:
            return result("uncertain", "detector_unavailable")
        try:
            output = np.asarray(self.model(batch, training=False))
            if output.shape != (1, 1) or output.dtype.kind != "f":
                return result("uncertain", "invalid_model_output")
            score = float(output[0, 0])
            if not 0 <= score <= 1:
                return result("uncertain", "invalid_model_output")
        except Exception:
            return result("uncertain", "detector_execution_failed")
        if score <= self.reject_at:
            return result("non_leaf", "below_or_at_reject_threshold", score)
        if score >= self.accept_at:
            return result("leaf", "above_or_at_accept_threshold", score)
        return result("uncertain", "between_thresholds", score)
