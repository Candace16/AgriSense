"""Offline software fixtures. Scores are injected; drawings have no field labels."""
import ast
from dataclasses import asdict
from hashlib import file_digest, sha256
from io import BytesIO
import json
from pathlib import Path
from unittest.mock import Mock

import numpy as np
from PIL import Image, ImageDraw
import pytest

from agrisense.semantic_leaf import detector as screen


def drawing(subject="leaf", size=(64, 48), fmt="PNG"):
    image = Image.new("RGB", size, "white")
    pen = ImageDraw.Draw(image)
    if subject == "leaf":
        pen.ellipse((3, 3, 35, 23), fill="green")
    elif subject == "building":
        pen.rectangle((8, 9, 38, 30), fill="gray", outline="black", width=3)
    buf = BytesIO()
    image.save(buf, fmt)
    return buf.getvalue()


def fixture_detector(output):
    return screen.Detector(Mock(return_value=np.asarray(output)), "fixture-only", 0.25, 0.75)


@pytest.mark.parametrize(("subject", "score", "decision"), [
    ("leaf", 0.9, "leaf"), ("building", 0.1, "non_leaf"), ("leaf", 0.5, "uncertain"),
    ("leaf", 0.75, "leaf"), ("building", 0.25, "non_leaf"),
    ("leaf", 0.74999, "uncertain"), ("building", 0.25001, "uncertain"),
    ("building", 0.0, "non_leaf"), ("leaf", 1.0, "leaf"),
    ("building", 0.24999, "non_leaf"), ("leaf", 0.75001, "leaf"),
])
def test_score_contract(subject, score, decision):
    detector = fixture_detector([[score]])
    result = asdict(detector.assess(drawing(subject)))
    assert set(result) == {"decision", "confidence", "leaf_score", "model_version", "reason", "quality_checks_passed"}
    assert result["decision"] == decision and result["leaf_score"] == score
    assert result["confidence"] == max(score, 1-score)
    assert result["model_version"] == "fixture-only" and result["reason"]
    batch, = detector.model.call_args.args
    assert batch.shape == (1, 160, 160, 3) and batch.dtype == np.float32
    assert batch.min() == -1 and batch.max() == 1
    assert detector.model.call_args.kwargs == {"training": False}


@pytest.mark.parametrize(("payload", "reason"), [
    (b"", "byte_size"), (b"broken", "decode"), (drawing(fmt="BMP"), "format"),
    (drawing(size=(2, 7)), "dimensions"), (drawing("blank"), "uniform"),
])
def test_quality_rejects_without_model(payload, reason):
    detector = fixture_detector([[1.]])
    result = detector.assess(payload)
    assert (result.decision, result.reason, result.leaf_score, result.confidence) == ("invalid_image", reason, None, None)
    detector.model.assert_not_called()


def test_pixel_budget_before_rgb_expansion(monkeypatch):
    # Synthetic header-size fixture without allocating a high-resolution bitmap.
    image = Image.new("RGB", (8, 8))
    monkeypatch.setattr(Image.Image, "size", property(lambda self: (4001, 4000)))
    monkeypatch.setattr(Image, "open", lambda stream: image)
    image.format = "PNG"
    convert = Mock(side_effect=AssertionError("RGB allocated before checking size"))
    monkeypatch.setattr(image, "convert", convert)
    result = screen.Detector().assess(b"fixture")
    assert result.decision == "invalid_image" and result.reason == "dimensions"
    convert.assert_not_called()


@pytest.mark.parametrize("output", [[[float("nan")]], [[float("inf")]], [[1.01]], [[-0.1]], [0.7], [[1]], [[0.2, 0.8]]])
def test_invalid_outputs_abstain(output):
    result = fixture_detector(output).assess(drawing())
    assert (result.decision, result.reason, result.confidence) == ("uncertain", "invalid_model_output", None)


def test_unavailable_and_crashed():
    result = screen.Detector().assess(drawing())
    assert (result.decision, result.reason, result.model_version) == ("uncertain", "detector_unavailable", None)
    model = Mock(side_effect=RuntimeError("fixture failure"))
    result = screen.Detector(model, "test", .25, .75).assess(drawing())
    assert (result.decision, result.reason, result.confidence) == ("uncertain", "detector_execution_failed", None)


def manifest(tmp_path, weights_hash, **changes):
    spec = dict(architecture=screen.ARCHITECTURE, preprocessing=screen.PREPROCESSING,
                model_version="test-only", reject_at=.25, accept_at=.75,
                weights_sha256=weights_hash, calibration_manifest_sha256="0"*64)
    spec.update(changes)
    data = json.dumps(spec).encode()
    (tmp_path / "detector.json").write_bytes(data)
    return sha256(data).hexdigest()


def test_missing_and_corrupt_bundle(tmp_path, monkeypatch):
    with pytest.raises(FileNotFoundError):
        screen.Detector.load(tmp_path, "0"*64)
    pin = manifest(tmp_path, "0"*64)
    with pytest.raises(FileNotFoundError):
        screen.Detector.load(tmp_path, pin)
    (tmp_path / "detector.weights.h5").write_bytes(b"fixture")
    with pytest.raises(ValueError, match="manifest"):
        screen.Detector.load(tmp_path, "0"*64)
    with pytest.raises(ValueError, match="weights"):
        screen.Detector.load(tmp_path, pin)
    pin = manifest(tmp_path, sha256(b"fixture").hexdigest())
    model = Mock()
    model.load_weights.side_effect = ValueError("fixture load failure")
    monkeypatch.setattr(screen, "build_model", lambda: model)
    with pytest.raises(ValueError, match="load failure"):
        screen.Detector.load(tmp_path, pin)


@pytest.mark.parametrize("reject,accept", [
    (.5, .75), (.25, .5), (.75, .25), (-.1, .75), (.25, 1.1), (False, .75),
])
def test_invalid_thresholds(reject, accept):
    with pytest.raises(ValueError, match="configuration"):
        screen.Detector(Mock(), "test", reject, accept)


def test_numeric_calibration_digest_is_invalid(tmp_path):
    pin = manifest(tmp_path, "0"*64, calibration_manifest_sha256=int("1"*64))
    with pytest.raises(ValueError, match="manifest"):
        screen.Detector.load(tmp_path, pin)


def test_architecture_and_weight_roundtrip_only(tmp_path):
    model = screen.build_model()
    assert model.input_shape == (None, 160, 160, 3) and model.output_shape == (None, 1)
    path = tmp_path / "detector.weights.h5"
    model.save_weights(path)  # Random initialization; disposable serialization test only.
    with path.open("rb") as stream:
        pin = manifest(tmp_path, file_digest(stream, "sha256").hexdigest())
    loaded = screen.Detector.load(tmp_path, pin)
    batch = np.zeros((1, 160, 160, 3), dtype=np.float32)
    np.testing.assert_allclose(loaded.model(batch, training=False), model(batch, training=False))


def test_dependency_boundary_and_rejected_request_side_effects(monkeypatch, tmp_path):
    # Only loader construction needs TensorFlow. No application service is a dependency.
    tree = ast.parse(Path(screen.__file__).read_text(encoding="utf8"))
    imports = {alias.name.split(".")[0] for node in ast.walk(tree) if isinstance(node, ast.Import)
               for alias in node.names}
    imports.update(node.module.split(".")[0] for node in ast.walk(tree) if isinstance(node, ast.ImportFrom))
    assert imports <= {"dataclasses", "hashlib", "io", "json", "pathlib", "re", "typing", "numpy", "PIL", "tensorflow"}
    import sqlite3
    import socket
    forbidden = Mock(side_effect=AssertionError("unexpected side effect"))
    monkeypatch.setattr(sqlite3, "connect", forbidden)
    monkeypatch.setattr(socket, "socket", forbidden)
    monkeypatch.chdir(tmp_path)
    for output, decision in ((0.1, "non_leaf"), (0.5, "uncertain")):
        assert fixture_detector([[output]]).assess(drawing()).decision == decision
    forbidden.assert_not_called()
    assert not list(tmp_path.iterdir())
