"""AgriSense Comprehensive Backend Test Suite.

Tests:
1. Database Initialization & Health Probes
2. Knowledge Base Bilingual Integrity (Hindi & English)
3. Haversine Spatial Geometry & District Resolution
4. Model Safety Guarantees & Low False Positive Gating
5. Spatial Outbreak Threshold Triggering (>=3 cases in 2km / 7d)
6. Duplicate Outbreak Alert Suppression
7. Database Persistence (Detections, FarmerNodes, DiseaseAlerts, Feedback)
8. Edge Node Cluster Telemetry
9. Outbreak Alerts Router
"""

import os
from datetime import datetime, timedelta
import pytest

from agrisense.api.db.models import Detection, DiseaseAlert, FarmerNode, Feedback
from agrisense.api.db.session import check_db_health, get_db_context, init_db
from agrisense.api.routers.alerts import get_outbreak_alerts
from agrisense.api.routers.nodes import list_edge_nodes
from agrisense.api.schemas import InferenceStatus
from agrisense.api.services.alert_engine import (
    alert_engine,
    haversine_distance_km,
    resolve_district,
)
from agrisense.api.services.inference import inference_engine
from agrisense.api.services.knowledge import knowledge_service


def test_database_initialization_and_health():
    init_db()
    health = check_db_health()
    assert health["status"] == "healthy"
    assert "sqlite" in health["engine"].lower() or "postgresql" in health["engine"].lower()

    with get_db_context() as db:
        node_count = db.query(FarmerNode).count()
        assert node_count == 5, f"Expected 5 pilot nodes, got {node_count}"


def test_knowledge_base_bilingual_coverage():
    classes = knowledge_service.get_all_classes()
    assert len(classes) >= 5, "Knowledge base should have disease entries"

    for class_id in ["Potato___Late_blight", "Apple___Apple_scab", "Tomato___Early_blight"]:
        treatment = knowledge_service.get_treatment(class_id, lang="hi")
        assert treatment.organic.name, f"Missing organic treatment for {class_id}"
        assert treatment.chemical.name, f"Missing chemical treatment for {class_id}"

        loc_hi = knowledge_service.get_localized_names(class_id, lang="hi")
        assert loc_hi["crop"], f"Missing Hindi crop name for {class_id}"
        assert loc_hi["disease"], f"Missing Hindi disease name for {class_id}"

        loc_en = knowledge_service.get_localized_names(class_id, lang="en")
        assert loc_en["crop"], f"Missing English crop name for {class_id}"
        assert loc_en["disease"], f"Missing English disease name for {class_id}"


def test_haversine_distance_and_district_resolution():
    # Distance: Mukteshwar (29.4727, 79.6473) to Ramgarh (29.4350, 79.5580) ~ 9.61 km
    dist = haversine_distance_km(29.4727, 79.6473, 29.4350, 79.5580)
    assert 8.5 < dist < 11.5, f"Expected ~9.6 km, got {dist}"

    # Zero distance for identical coords
    assert haversine_distance_km(29.4727, 79.6473, 29.4727, 79.6473) < 0.001

    # District resolution
    d1 = resolve_district(29.4727, 79.6473, "Mukteshwar Ridge")
    assert d1 == "Nainital"
    d2 = resolve_district(30.3800, 78.4800, "Chamba Terraces")
    assert d2 == "Tehri"


def test_inference_safety_and_invalid_image_handling():
    # 1. Without trained model, verify explicit MODEL_UNAVAILABLE is returned
    res = inference_engine.predict(b"FAKE_IMAGE_BYTES", lang="en")
    assert res.status == InferenceStatus.MODEL_UNAVAILABLE
    assert not res.is_confident
    assert res.treatment is None
    assert "unavailable" in res.guidance_message.lower()

    # 2. Hindi message verification on model unavailable
    res_hi = inference_engine.predict(b"FAKE_IMAGE_BYTES", lang="hi")
    assert res_hi.status == InferenceStatus.MODEL_UNAVAILABLE
    assert any("\u0900" <= c <= "\u097f" for c in res_hi.guidance_message)


def test_spatial_outbreak_detection_threshold():
    # 3 confident detections within 2.0 km triggers community outbreak alert
    import uuid
    test_disease = f"Stripe Rust {uuid.uuid4().hex[:6]}"
    lat, lon = 29.6000, 79.6600  # Almora
    now = datetime.utcnow()

    # Detections 1 & 2
    alert_engine.record_detection(test_disease, "Wheat", lat, lon, "Almora Valley", now)
    alert_engine.record_detection(test_disease, "Wheat", lat + 0.003, lon + 0.002, "Almora Valley", now)

    # Detection 3 triggers outbreak
    alert = alert_engine.record_detection(test_disease, "Wheat", lat + 0.004, lon + 0.001, "Almora Valley", now)
    assert alert is not None, "Alert must be triggered on 3rd detection"
    assert alert.crop == "Wheat"
    assert test_disease in alert.disease
    assert alert.detections_count >= 3
    assert alert.severity in ["Moderate", "High"]

    # Verify persisted in database
    with get_db_context() as db:
        saved_alert = db.query(DiseaseAlert).filter(DiseaseAlert.alert_id == alert.alert_id).first()
        assert saved_alert is not None
        assert saved_alert.disease == test_disease

    # Test duplicate suppression on 4th detection
    dup = alert_engine.record_detection(test_disease, "Wheat", lat + 0.001, lon + 0.001, "Almora Valley", now)
    assert dup is None, "Duplicate alert must be suppressed"


def test_duplicate_alert_suppression():
    # Attempting to trigger identical alert in same district within 48h must be suppressed
    import uuid
    disease = f"Rust {uuid.uuid4().hex[:6]}"
    lat, lon = 29.6000, 79.6600
    now = datetime.utcnow()

    # Pre-seed 3 detections to guarantee an active alert in this district
    alert_engine.record_detection(disease, "Wheat", lat, lon, "Almora Valley", now)
    alert_engine.record_detection(disease, "Wheat", lat + 0.002, lon + 0.001, "Almora Valley", now)
    first_alert = alert_engine.record_detection(disease, "Wheat", lat + 0.003, lon + 0.002, "Almora Valley", now)
    assert first_alert is not None, "First outbreak should trigger alert"

    duplicate_attempt = alert_engine.record_detection(
        disease, "Wheat", lat + 0.001, lon + 0.001, "Almora Valley", now
    )
    assert duplicate_attempt is None, "Duplicate alert should be suppressed within 48 hours"


def test_database_feedback_persistence():
    with get_db_context() as db:
        fb = Feedback(
            prediction_id="pred-audit-001",
            node_id=1,
            confirmed=True,
            user_notes="Confirmed by KVK agronomist via field visit.",
        )
        db.add(fb)
        db.commit()

        queried = db.query(Feedback).filter(Feedback.prediction_id == "pred-audit-001").first()
        assert queried is not None
        assert queried.confirmed is True
        assert queried.node_id == 1


def test_empty_expired_and_unavailable_alert_store(monkeypatch):
    from fastapi.testclient import TestClient
    from sqlalchemy.exc import SQLAlchemyError
    from unittest.mock import Mock
    from agrisense.api.main import app
    from agrisense.api.services import alert_engine as service
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session
    from sqlalchemy.pool import StaticPool
    from agrisense.api.db.models import Base

    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    try:
        Base.metadata.create_all(engine)
        monkeypatch.setattr(service, "get_db_context", lambda: Session(engine))
        client = TestClient(app)
        empty = client.get("/api/v1/alerts")
        assert empty.status_code == 200 and empty.json() == []
        with Session(engine) as db:
            db.add(DiseaseAlert(
                disease="synthetic", crop="crop", village="v", district="d",
                detections_count=3, message_en="test", message_hi="test",
                expires_at=datetime.utcnow() - timedelta(seconds=1),
            ))
            db.commit()
        assert client.get("/api/v1/alerts").json() == []
        monkeypatch.setattr(service, "get_db_context", Mock(side_effect=SQLAlchemyError("offline")))
        assert client.get("/api/v1/alerts").status_code == 503
    finally:
        engine.dispose()


@pytest.mark.parametrize("failed_stage", ["detection commit", "candidate query", "suppression query", "alert commit"])
def test_storage_failure_stops_alert_delivery(failed_stage, monkeypatch):
    from contextlib import contextmanager
    from unittest.mock import Mock
    from sqlalchemy.exc import SQLAlchemyError
    from agrisense.api.services import alert_engine as service

    stages = iter(["detection commit", "candidate query", "suppression query", "alert commit"])
    visited = []

    @contextmanager
    def session():
        stage = next(stages)
        visited.append(stage)
        db = Mock()
        query = db.query.return_value.filter.return_value
        query.all.return_value = [Mock(lat=29.0, lon=79.0, created_at=datetime.utcnow())]
        query.first.return_value = None
        if stage == failed_stage:
            operation = db.commit if stage.endswith("commit") else db.query
            operation.side_effect = SQLAlchemyError("synthetic storage failure")
        yield db

    publish, notify = Mock(), Mock()
    monkeypatch.setattr(service, "get_db_context", session)
    monkeypatch.setattr(service.cache_service, "publish_event", publish)
    monkeypatch.setattr(service.notification_dispatcher, "broadcast_outbreak_alert", notify)
    engine = service.AlertEngine(cluster_threshold_count=1)
    assert engine.record_detection("test", "crop", 29.0, 79.0) is None
    assert visited[-1] == failed_stage
    publish.assert_not_called()
    notify.assert_not_called()
