"""AgriSense SQLAlchemy ORM Models for PostGIS / PostgreSQL Persistence.

Stores:
1. Detection: Leaf diagnosis telemetry, geospatial coordinates, confidence.
   (Strict Zero-Transit rule: Leaf image bytes are NEVER stored).
2. FarmerNode: Edge node cluster statuses for the 5 Uttarakhand districts.
3. DiseaseAlert: Spatial outbreak incident records with expiration.
4. Feedback: Farmer / agronomist label verifications and corrections.
5. FederatedRound: Global FL convergence and round metrics.
6. ModelMetrics: Historical latency, ECE, and empirical evaluation metrics.
"""

from datetime import datetime, timedelta
import uuid
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class Account(Base):
    __tablename__ = "accounts"
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(254), unique=True, nullable=False)
    password_hash = Column(String(200), nullable=False)
    name = Column(String(80), nullable=False)
    role = Column(String(16), nullable=False)
    focus = Column(String(120), nullable=False, default="")


class AccountSession(Base):
    __tablename__ = "account_sessions"
    digest = Column(String(64), primary_key=True)
    user_id = Column(String(36), ForeignKey("accounts.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False, index=True)


class NotebookEntry(Base):
    __tablename__ = "notebook_entries"
    user_id = Column(String(36), ForeignKey("accounts.id"), primary_key=True)
    key = Column(String(36), primary_key=True)
    kind = Column(String(16), nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class RecordedScan(Base):
    __tablename__ = "recorded_scans"
    user_id = Column(String(36), ForeignKey("accounts.id"), primary_key=True)
    key = Column(String(36), primary_key=True)
    result = Column(Text, nullable=False)
    lat = Column(Float, nullable=True)
    lon = Column(Float, nullable=True)


class Detection(Base):
    __tablename__ = "detections"

    id = Column(String(64), primary_key=True, default=lambda: f"det-{uuid.uuid4().hex[:12]}")
    prediction_id = Column(String(64), index=True, nullable=False)
    class_id = Column(String(128), index=True, nullable=False)
    crop = Column(String(64), index=True, nullable=False)
    disease = Column(String(128), index=True, nullable=False)
    confidence = Column(Float, nullable=False)
    is_confident = Column(Boolean, default=True, nullable=False)
    status = Column(String(32), default="success", nullable=False)
    
    # Geospatial Coordinates (Decimal degrees WGS84)
    lat = Column(Float, nullable=True, index=True)
    lon = Column(Float, nullable=True, index=True)
    village = Column(String(128), default="Uttarakhand Pilot", nullable=False)
    district = Column(String(64), default="Nainital", nullable=False, index=True)
    
    node_id = Column(Integer, default=1, nullable=False)
    guidance_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)

    __table_args__ = (
        Index("idx_detection_disease_time", "disease", "created_at"),
        Index("idx_detection_spatial", "lat", "lon"),
    )


class FarmerNode(Base):
    __tablename__ = "farmer_nodes"

    node_id = Column(Integer, primary_key=True)
    name = Column(String(128), nullable=False)
    village = Column(String(128), nullable=False)
    district = Column(String(64), nullable=False, index=True)
    status = Column(String(32), default="idle", nullable=False)  # online, training, idle, offline
    local_samples_count = Column(Integer, default=0, nullable=False)
    current_round = Column(Integer, default=1, nullable=False)
    accuracy = Column(Float, default=0.0, nullable=False)
    last_weight_update = Column(DateTime, default=datetime.utcnow, nullable=False)


class DiseaseAlert(Base):
    __tablename__ = "disease_alerts"

    alert_id = Column(String(64), primary_key=True, default=lambda: f"alert-{uuid.uuid4().hex[:8]}")
    disease = Column(String(128), nullable=False, index=True)
    crop = Column(String(64), nullable=False)
    village = Column(String(128), nullable=False)
    district = Column(String(64), nullable=False, index=True)
    cluster_radius_km = Column(Float, default=2.0, nullable=False)
    detections_count = Column(Integer, default=3, nullable=False)
    severity = Column(String(32), default="high", nullable=False)  # high, moderate, low
    message_en = Column(Text, nullable=False)
    message_hi = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    expires_at = Column(DateTime, default=lambda: datetime.utcnow() + timedelta(days=7), nullable=False)
    is_active = Column(Boolean, default=True, index=True, nullable=False)


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(String(64), primary_key=True, default=lambda: f"fb-{uuid.uuid4().hex[:8]}")
    prediction_id = Column(String(64), index=True, nullable=False)
    node_id = Column(Integer, nullable=False)
    confirmed = Column(Boolean, nullable=False)
    corrected_class_id = Column(String(128), nullable=True)
    user_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class FederatedRound(Base):
    __tablename__ = "federated_rounds"

    round_number = Column(Integer, primary_key=True)
    strategy = Column(String(32), default="FedProx", nullable=False)
    participating_nodes = Column(Integer, default=5, nullable=False)
    train_loss = Column(Float, nullable=True)
    train_accuracy = Column(Float, nullable=True)
    val_loss = Column(Float, nullable=True)
    val_accuracy = Column(Float, nullable=True)
    dp_epsilon = Column(Float, nullable=True)
    checkpoint_path = Column(String(256), nullable=True)
    completed_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ModelMetrics(Base):
    __tablename__ = "model_metrics"

    id = Column(String(64), primary_key=True, default=lambda: f"eval-{uuid.uuid4().hex[:8]}")
    eval_timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    model_type = Column(String(64), default="federated_mobilenetv2", nullable=False)
    accuracy = Column(Float, nullable=False)
    top3_accuracy = Column(Float, nullable=False)
    macro_f1 = Column(Float, nullable=False)
    ece = Column(Float, nullable=False)
    p50_latency_ms = Column(Float, nullable=False)
    p95_latency_ms = Column(Float, nullable=False)
    p99_latency_ms = Column(Float, nullable=False)


class EmailCode(Base):
    __tablename__ = "email_codes"
    email = Column(String(254), primary_key=True)
    purpose = Column(String(16), primary_key=True)
    salt = Column(String(32), nullable=False)
    digest = Column(String(64), nullable=False)
    issued = Column(Integer, nullable=False, index=True)
    attempts = Column(Integer, nullable=False, default=0)
