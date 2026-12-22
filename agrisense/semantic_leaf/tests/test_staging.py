"""Synthetic end-to-end decision tests. No field labels, writes or notifications."""
from unittest.mock import Mock

import numpy as np
import pytest

from agrisense.api.services.inference import ClassSupport
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.semantic_leaf.detector import Detector
from agrisense.semantic_leaf.staging import assess
from agrisense.semantic_leaf.tests.test_detector import drawing


@pytest.mark.parametrize("score,payload,status", [
    (.25, "leaf", "non_leaf"), (.50, "leaf", "uncertain"), (1.1, "leaf", "uncertain"),
    (None, "leaf", "uncertain"), (.95, "blank", "invalid_image"), (.95, None, "invalid_image"),
])
def test_early_stop(score, payload, status):
    engine = Mock()
    detector = Detector(Mock(return_value=np.array([[score]])), "fixture", .25, .75) if score is not None else None
    out = assess(drawing(payload) if payload else b"bad", "Apple", detector, engine)
    assert out.status == status and not out.ranked and not engine.mock_calls


@pytest.mark.parametrize("crop,loaded,score,supported,status", [
    ("Apple", True, .90, True, "success"), ("Apple", False, .90, True, "model_unavailable"),
    ("Rice", True, .90, True, "unsupported_crop"), ("Apple", True, .54, True, "uncertain_retake"),
    ("Apple", True, .90, False, "insufficient_validation_support"), ("Tomato", True, .90, True, "crop_mismatch"),
])
def test_accepted_path(crop, loaded, score, supported, status):
    engine = Mock()
    engine.is_model_loaded = loaded
    engine.preprocess_image.return_value = (np.zeros((1, 160, 160, 3)), None)
    output = np.array([[score, 1-score] + [0.0]*36])
    engine._run_raw_inference.return_value = output
    engine._support = {PLANT_VILLAGE_CLASSES[0]: ClassSupport(1, supported)}
    detector = Detector(Mock(return_value=np.array([[.75]])), "fixture", .25, .75)
    assert assess(drawing(), crop, detector, engine).status == status
    if status in {"model_unavailable", "unsupported_crop"}:
        engine._run_raw_inference.assert_not_called()


def test_detector_crash():
    engine = Mock()
    detector = Mock()
    detector.assess.side_effect = RuntimeError("fixture")
    assert assess(drawing(), "Apple", detector, engine).status == "staging_error"
    assert not engine.mock_calls


def test_rejection_has_no_application_side_effects(monkeypatch, tmp_path):
    import socket
    import sqlite3
    from agrisense.api.services.alert_engine import alert_engine

    forbidden = Mock(side_effect=AssertionError("unexpected side effect"))
    monkeypatch.setattr(socket, "socket", forbidden)
    monkeypatch.setattr(sqlite3, "connect", forbidden)
    monkeypatch.setattr(alert_engine, "record_detection", forbidden)
    monkeypatch.chdir(tmp_path)
    engine = Mock()
    detector = Detector(Mock(return_value=np.array([[.1]])), "fixture", .25, .75)
    assert assess(drawing(), "Apple", detector, engine).status == "non_leaf"
    assert not engine.mock_calls and not list(tmp_path.iterdir())
    forbidden.assert_not_called()
