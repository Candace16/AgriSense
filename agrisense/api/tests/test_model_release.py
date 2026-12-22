"""Release integrity and safe HTTP inference with synthetic images only."""
from io import BytesIO
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from unittest.mock import Mock

from fastapi.testclient import TestClient
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import pytest

from agrisense.api.main import app
from agrisense.api.services.inference import AgriSenseInferenceEngine, inference_engine, load_class_support
from agrisense.model.labels import PLANT_VILLAGE_CLASSES
from agrisense.model.release import (
    CHECKPOINT_SHA256, DEFAULT_RELEASE, MANIFEST, RELEASE_ENV, build_release, file_hash, verify_release,
)
from agrisense.model.training_data import decode_verified_rgb


def png_bytes(image):
    with BytesIO() as stream:
        image.save(stream, format="PNG")
        return stream.getvalue()


def synthetic_scene(kind):
    if kind == "noise":
        return Image.fromarray(np.random.default_rng(11).integers(0, 256, (96, 96, 3), dtype=np.uint8))
    image = Image.new("RGB", (96, 96), "tan")
    draw = ImageDraw.Draw(image)
    if kind == "building":
        draw.rectangle((12, 25, 82, 88), fill="gray")
        for x in (20, 40, 60):
            draw.rectangle((x, 35, x + 10, 55), fill="steelblue")
    else:
        draw.ellipse((15, 10, 80, 87), fill="forestgreen")
        draw.line((30, 80, 65, 20), fill="lightgreen", width=2)
        if kind == "spotted":
            for x, y in ((30, 40), (57, 50), (45, 65)):
                draw.ellipse((x, y, x + 7, y + 5), fill="saddlebrown")
        if kind == "blur":
            image = image.filter(ImageFilter.GaussianBlur(radius=12))
    return image


@pytest.mark.parametrize("kind", ["noise", "building", "blur", "plain_leaf", "spotted"])
def test_nonuniform_controls_reach_existing_gate(kind, install_stub):
    install_stub(prediction("Apple___Apple_scab", 0.61))
    result = post(TestClient(app), png_bytes(synthetic_scene(kind))).json()
    assert result["status"] == "uncertain_retake"
    assert result["top_prediction"]["confidence"] == 0.61
    assert result["treatment"] is None


@pytest.mark.parametrize(("kind", "color", "size", "status"), [
    ("solid", "gray", (64, 64), "image_quality_retake"),
    ("solid", "black", (64, 64), "image_quality_retake"),
    ("solid", "white", (64, 64), "image_quality_retake"),
    ("solid", "forestgreen", (64, 64), "image_quality_retake"),
    ("tiny", "red", (7, 48), "image_quality_retake"),
    ("bad", None, None, "invalid_image"),
])
def test_unusable_images_stop_before_inference(kind, color, size, status, monkeypatch):
    from agrisense.api.services import alert_engine as alerts
    from agrisense.api.services.knowledge import knowledge_service

    forbidden = Mock(side_effect=AssertionError("Unusable image crossed the rejection boundary"))
    monkeypatch.setattr(inference_engine, "_model", forbidden)
    monkeypatch.setattr(knowledge_service, "get_treatment", forbidden)
    monkeypatch.setattr(alerts.alert_engine, "record_detection", forbidden)
    monkeypatch.setattr(alerts, "get_db_context", forbidden)
    monkeypatch.setattr(alerts.cache_service, "publish_event", forbidden)
    monkeypatch.setattr(alerts.notification_dispatcher, "broadcast_outbreak_alert", forbidden)
    data = b"unreadable"
    if kind != "bad":
        image = Image.new("RGB", size, color)
        if kind == "tiny":
            image.putpixel((0, 0), (255, 255, 255))
        data = png_bytes(image)
    result = post(TestClient(app), data, lat="29", lon="79").json()
    assert result["status"] == status and not result["is_confident"]
    assert result["top_prediction"] is None and result["top_3"] == []
    assert result["treatment"] is None
    forbidden.assert_not_called()


def test_source_limits_before_conversion(monkeypatch, install_stub):
    import agrisense.api.services.inference as serving

    image = synthetic_scene("plain_leaf").resize((8, 9))
    data = png_bytes(image)
    install_stub(prediction("Apple___Apple_scab", 0.61))
    monkeypatch.setattr(serving, "MAX_SOURCE_PIXELS", 72)
    assert post(TestClient(app), data).json()["status"] == "uncertain_retake"
    monkeypatch.setattr(serving, "MAX_SOURCE_PIXELS", 71)
    convert = Mock(side_effect=AssertionError("Oversize source was expanded"))
    monkeypatch.setattr(Image.Image, "convert", convert)
    assert post(TestClient(app), data).json()["status"] == "image_quality_retake"
    convert.assert_not_called()


@pytest.fixture(scope="module")
def release():
    with TemporaryDirectory(prefix="agrisense-release-tests-") as temp:
        bundle = Path(temp) / "release"
        build_release(bundle)
        yield bundle


@pytest.fixture
def temp():
    with TemporaryDirectory(prefix="agrisense-api-case-") as directory:
        yield Path(directory)


@pytest.fixture(scope="module")
def synthetic():
    # A bounded grayscale gradient exercises color conversion and non-square resizing.
    image = np.tile(np.arange(37, dtype=np.uint8) * 7, (23, 1))
    with BytesIO() as stream:
        Image.fromarray(image).save(stream, format="PNG")
        return stream.getvalue()


def post(client, image, **data):
    return client.post("/api/v1/predict", files={"image": ("synthetic.png", image, "image/png")}, data=data)


def prediction(class_id, score):
    index = PLANT_VILLAGE_CLASSES.index(class_id)
    values = np.full((1, 38), (1 - score) / 37, dtype=np.float64)
    values[0, index] = score
    return values


@pytest.fixture
def install_stub(monkeypatch):
    monkeypatch.setattr(inference_engine, "_support", load_class_support(DEFAULT_RELEASE))
    def install(scores):
        def model(batch, *, training):
            assert batch.shape == (1, 160, 160, 3)
            assert batch.dtype == np.float32 and training is False
            return scores
        monkeypatch.setattr(inference_engine, "_model", model)
    return install


def test_loaded_release_runs_real_checkpoint_over_http(release, synthetic, monkeypatch, record_property):
    monkeypatch.setenv(RELEASE_ENV, str(release))
    try:
        with TestClient(app) as client:
            ready = client.get("/ready")
            assert ready.status_code == 200
            assert ready.json()["release_id"] == MANIFEST["release_id"]
            assert ready.json()["active_runtime"] == "verified_keras"
            assert file_hash(verify_release(release)) == CHECKPOINT_SHA256
            result = post(client, synthetic)
            assert result.status_code == 200
            data = result.json()
            assert data["status"] in {"success", "uncertain_retake", "insufficient_validation_support"}
            assert data["prediction_id"].startswith("pred-")
            assert len(data["top_3"]) == 3 and data["top_prediction"] == data["top_3"][0]
            batch, error = inference_engine.preprocess_image(synthetic)
            assert error is None
            scores = inference_engine._run_raw_inference(batch)[0]
            indices = np.argsort(-scores, kind="stable")[:3]
            assert [row["class_id"] for row in data["top_3"]] == [PLANT_VILLAGE_CLASSES[i] for i in indices]
            np.testing.assert_allclose([row["confidence"] for row in data["top_3"]], scores[indices], atol=1e-6)
            record_property("synthetic_smoke", json.dumps({
                "status": data["status"], "candidates": data["top_3"], "treatment": data["treatment"] is not None,
            }))
            print(f"Synthetic checkpoint smoke: {data['status']}, {len(data['top_3'])} ranked scores")
    finally:
        monkeypatch.setenv(RELEASE_ENV, "")
        inference_engine.reload()


@pytest.mark.parametrize("artifact", ("model.keras", "class_labels.json", "validation.json", "release.json"))
def test_corrupt_release_members_are_rejected(release, temp, artifact):
    copy = temp / "corrupt"
    shutil.copytree(release, copy)
    with (copy / artifact).open("ab") as stream:
        stream.write(b"tampered")
    engine = AgriSenseInferenceEngine(copy)
    assert not engine.is_model_loaded
    assert engine.load_status == "release_rejected"


def test_existing_release_directory_is_preserved(release):
    with pytest.raises(FileExistsError):
        build_release(release)
    assert file_hash(verify_release(release)) == CHECKPOINT_SHA256


def test_missing_release_503_and_no_real_demo_fallback(temp, synthetic, monkeypatch):
    monkeypatch.setenv(RELEASE_ENV, str(temp / "missing"))
    with TestClient(app) as client:
        assert client.get("/ready").status_code == 503
        result = post(client, synthetic).json()
        assert result["status"] == "model_unavailable"
        assert result["top_prediction"] is None and result["top_3"] == []
        assert result["treatment"] is None and result["is_confident"] is False
        assert result["prediction_id"].startswith("pred-")
        assert not result["prediction_id"].startswith("pred-demo-")
    monkeypatch.setenv(RELEASE_ENV, "")
    inference_engine.reload()


def test_training_and_serving_decode_identical_bytes(temp, synthetic):
    path = temp / "synthetic/leaf.png"
    path.parent.mkdir()
    path.write_bytes(synthetic)
    training = decode_verified_rgb(temp, "synthetic/leaf.png", file_hash(path))
    serving, error = inference_engine.preprocess_image(synthetic)
    assert error is None
    assert training.shape == (160, 160, 3) and training.dtype == np.float32
    np.testing.assert_array_equal(training, serving[0])


def test_invalid_image_never_calls_the_model(monkeypatch):
    def fail(*args, **kwargs):
        pytest.fail("Invalid input reached the model")
    monkeypatch.setattr(inference_engine, "_model", fail)
    result = post(TestClient(app), b"not an image").json()
    assert result["status"] == "invalid_image"
    assert result["top_prediction"] is None and result["treatment"] is None


@pytest.mark.parametrize("scores", [
    np.zeros((1, 37), dtype=np.float32),
    np.zeros((1, 38), dtype=np.float32),
    np.full((1, 38), np.nan),
    np.full((1, 38), np.inf),
    np.full((1, 38), -0.1),
    np.full((1, 38), 2.0),
    np.full((1, 38), "0.9"),
], ids=["wrong-shape", "bad-sum", "nan", "infinity", "negative", "above-one", "non-numeric"])
def test_malformed_output_has_no_predictions(scores, synthetic, install_stub):
    install_stub(scores)
    result = post(TestClient(app), synthetic).json()
    assert result["status"] == "model_unavailable"
    assert result["top_3"] == [] and result["treatment"] is None
    assert result["is_confident"] is False


def test_policy_is_server_owned_and_uses_unrounded_confidence(synthetic, install_stub):
    install_stub(prediction("Apple___Apple_scab", 0.64999))
    result = post(TestClient(app), synthetic, confidence_threshold="0").json()
    assert result["status"] == "uncertain_retake"
    assert result["top_prediction"]["confidence"] == 0.64999
    assert result["confidence_threshold_applied"] == 0.65
    assert result["treatment"] is None


def test_success_uses_catalog_and_high_override_is_ignored(synthetic, install_stub):
    install_stub(prediction("Apple___Apple_scab", 0.9))
    result = post(TestClient(app), synthetic, confidence_threshold="1").json()
    assert result["status"] == "success" and result["is_confident"]
    assert result["top_prediction"]["class_id"] == "Apple___Apple_scab"
    assert len(result["top_3"]) == 3 and result["treatment"]
    assert result["confidence_threshold_applied"] == 0.65


def test_healthy_is_explicit_and_has_no_treatment_or_outbreak(synthetic, install_stub, monkeypatch):
    from agrisense.api.routers import predict

    def fail(*args, **kwargs):
        pytest.fail("Healthy result entered the disease outbreak path")

    monkeypatch.setattr(predict.alert_engine, "record_detection", fail)
    install_stub(prediction("Tomato___healthy", 0.9))
    result = post(TestClient(app), synthetic, lat="29", lon="79").json()
    assert result["status"] == "success" and result["top_prediction"]["class_id"] == "Tomato___healthy"
    assert "healthy leaf" in result["guidance_message"]
    assert result["treatment"] is None


def test_missing_catalog_entry_has_no_invented_treatment(synthetic, install_stub):
    install_stub(prediction("Apple___Black_rot", 0.9))
    result = post(TestClient(app), synthetic).json()
    assert result["status"] == "success"
    assert result["treatment"] is None and "unavailable" in result["guidance_message"]


@pytest.mark.parametrize(("class_id", "crop"), [
    ("Apple___Apple_scab", "  ApPlE  "),
    ("Apple___Apple_scab", None),
    ("Apple___Apple_scab", "   "),
    ("Cherry_(including_sour)___Powdery_mildew", "cherry"),
    ("Pepper,_bell___Bacterial_spot", "  BeLL PePPer "),
])
def test_matching_crop_gate(class_id, crop, synthetic, install_stub):
    install_stub(prediction(class_id, 0.8537))
    result = post(TestClient(app), synthetic, **({"crop": crop} if crop is not None else {})).json()
    assert result["status"] == "success" and result["is_confident"]
    assert result["top_prediction"]["class_id"] == class_id
    assert result["top_prediction"]["confidence"] == 0.8537


ZERO_SUPPORT = [
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot", "Corn_(maize)___Common_rust_",
    "Corn_(maize)___Northern_Leaf_Blight", "Corn_(maize)___healthy", "Grape___healthy",
    "Squash___Powdery_mildew", "Tomato___Tomato_mosaic_virus",
]


def test_approved_support_map():
    support = load_class_support(DEFAULT_RELEASE)
    assert list(support) == PLANT_VILLAGE_CLASSES
    assert {label for label, row in support.items() if not row.verified} == set(ZERO_SUPPORT)
    assert all(row.verified == (row.image_count > 0) for row in support.values())
    assert sum(row.image_count for row in support.values()) == 7725


def test_geotagged_allowed_result_uses_original_score_and_id(synthetic, install_stub, monkeypatch):
    from agrisense.api.routers.predict import alert_engine

    record = Mock()
    monkeypatch.setattr(alert_engine, "record_detection", record)
    install_stub(prediction("Apple___Apple_scab", 0.812345))
    result = post(TestClient(app), synthetic, crop="apple", lat="29", lon="79").json()
    assert result["status"] == "success" and result["treatment"]
    record.assert_called_once()
    assert record.call_args.kwargs["confidence"] == 0.812345
    assert record.call_args.kwargs["prediction_id"] == result["prediction_id"]


@pytest.mark.parametrize(("class_id", "score", "crop", "expected"), [
    *((label, 0.9137, " MAIZE " if label.startswith("Corn_") else "", "insufficient_validation_support")
      for label in ZERO_SUPPORT),
    ("Apple___Apple_scab", 0.9137, "potato", "crop_mismatch"),
    ("Apple___Apple_scab", 0.9137, "pineapple", "unsupported_crop"),
    ("Apple___Apple_scab", 0.9137, "apple or potato", "unsupported_crop"),
    ("Corn_(maize)___Common_rust_", 0.64, "apple", "uncertain_retake"),
    ("Apple___healthy", 0.9137, "apple", "success"),
    ("Apple___Apple_scab", float("nan"), "", "model_unavailable"),
    ("Apple___Apple_scab", None, "", "model_unavailable"),
])
def test_geotagged_non_actionable_paths(class_id, score, crop, expected, synthetic, install_stub, monkeypatch):
    from agrisense.api.services import alert_engine as alerts
    from agrisense.api.services.knowledge import knowledge_service

    forbidden = Mock(side_effect=AssertionError("Blocked prediction reached a downstream operation"))
    monkeypatch.setattr(knowledge_service, "get_treatment", forbidden)
    monkeypatch.setattr(alerts.alert_engine, "record_detection", forbidden)
    monkeypatch.setattr(alerts, "get_db_context", forbidden)
    monkeypatch.setattr(alerts.cache_service, "publish_event", forbidden)
    monkeypatch.setattr(alerts.notification_dispatcher, "broadcast_outbreak_alert", forbidden)
    if score is None:
        monkeypatch.setattr(inference_engine, "_model", None)
    else:
        scores = prediction(class_id, score)
        install_stub(scores)
    result = post(TestClient(app), synthetic, crop=crop, lat="29", lon="79").json()
    assert result["status"] == expected
    assert result["is_confident"] == (expected == "success")
    assert result["treatment"] is None
    forbidden.assert_not_called()
    if expected in {"unsupported_crop", "model_unavailable"}:
        assert result["top_prediction"] is None and result["top_3"] == []
    else:
        indices = np.argsort(-scores[0], kind="stable")[:3]
        assert result["top_prediction"] == result["top_3"][0]
        assert [(r["class_id"], r["confidence"]) for r in result["top_3"]] == [
            (PLANT_VILLAGE_CLASSES[i], scores[0, i]) for i in indices
        ]

def test_disagreeing_leaf_views_request_retake(synthetic, monkeypatch):
    monkeypatch.setattr(inference_engine, "_support", load_class_support(DEFAULT_RELEASE))
    outputs = iter([prediction("Apple___Apple_scab", 0.95), prediction("Tomato___Early_blight", 0.95)])
    monkeypatch.setattr(inference_engine, "_model", lambda batch, training: next(outputs))
    result = post(TestClient(app), synthetic).json()
    assert result["status"] == "uncertain_retake"
    assert result["typical_symptoms"] is None and result["treatment"] is None


def test_confident_disease_includes_reference_symptoms(synthetic, install_stub):
    from agrisense.api.services.knowledge import knowledge_service
    install_stub(prediction("Apple___Apple_scab", 0.95))
    result = post(TestClient(app), synthetic).json()
    assert result["status"] == "success"
    assert result["typical_symptoms"] == knowledge_service.typical_symptoms("Apple___Apple_scab", "en")
    assert result["typical_symptoms"]

def test_reference_symptoms_cover_supported_diseases():
    from agrisense.api.services.knowledge import knowledge_service
    for label, support in load_class_support(DEFAULT_RELEASE).items():
        if support.verified and not label.endswith("___healthy"):
            for language in ("en", "hi"):
                assert knowledge_service.typical_symptoms(label, language), (label, language)
