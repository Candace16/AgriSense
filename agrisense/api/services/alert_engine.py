"""AgriSense Spatial-Temporal Outbreak Alert Engine.

Surveillance criteria:
>= 3 confident detections of identical disease within 2.0 km radius within a 7-day rolling window.

Features:
- Haversine great-circle spatial metric calculation.
- Persistent SQL storage (PostgreSQL/PostGIS or local SQLite).
- Duplicate alert suppression (suppresses duplicate alerts for the same disease & zone within 48h).
- Alert expiration (7-day lifecycle).
- Realtime event broadcast over Redis Pub/Sub.
- Multi-channel notification dispatch (Console, WhatsApp, SMS).
- Uttarakhand 5 pilot district tracking (Almora, Tehri, Pauri, Nainital, Chamoli).
"""

from datetime import datetime, timedelta
import math
from typing import List, Optional
import uuid

from agrisense.api.db.models import Detection, DiseaseAlert
from agrisense.api.db.session import get_db_context
from agrisense.api.schemas import OutbreakAlert
from agrisense.api.services.cache import cache_service
from agrisense.api.services.notifier import notification_dispatcher

# Uttarakhand Pilot District Coordinate Centroids
DISTRICT_CENTROIDS = {
    "Nainital": (29.4727, 79.6473),
    "Almora": (29.6000, 79.6600),
    "Tehri": (30.3800, 78.4800),
    "Pauri": (30.1400, 78.7800),
    "Chamoli": (30.4100, 79.3200),
}


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes great-circle distance between two GPS coordinates in kilometers."""
    r = 6371.0  # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return r * c


def resolve_district(lat: float, lon: float, village: str = "") -> str:
    """Resolves nearest pilot district from coordinates or village text."""
    v_lower = village.lower()
    for d in DISTRICT_CENTROIDS:
        if d.lower() in v_lower:
            return d

    min_dist = float("inf")
    closest_district = "Nainital"
    for d, (d_lat, d_lon) in DISTRICT_CENTROIDS.items():
        dist = haversine_distance_km(lat, lon, d_lat, d_lon)
        if dist < min_dist:
            min_dist = dist
            closest_district = d
    return closest_district


class AlertEngine:
    def __init__(
        self,
        cluster_radius_km: float = 2.0,
        cluster_threshold_count: int = 3,
        window_days: int = 7,
    ):
        self.radius_km = cluster_radius_km
        self.threshold_count = cluster_threshold_count
        self.window_days = window_days

    def record_detection(
        self,
        disease: str,
        crop: str,
        lat: float,
        lon: float,
        village: str = "Uttarakhand Cluster",
        timestamp: Optional[datetime] = None,
        prediction_id: Optional[str] = None,
        confidence: float = 0.90,
    ) -> Optional[OutbreakAlert]:
        """Records a new confident scan and checks if outbreak threshold is triggered."""
        now = timestamp or datetime.utcnow()
        pred_id = prediction_id or f"pred-{uuid.uuid4().hex[:10]}"
        district = resolve_district(lat, lon, village)

        # 1. Persist Detection into Database
        try:
            with get_db_context() as db:
                db_det = Detection(
                    prediction_id=pred_id,
                    class_id=disease.replace(" ", "_"),
                    crop=crop,
                    disease=disease,
                    confidence=confidence,
                    is_confident=True,
                    status="success",
                    lat=lat,
                    lon=lon,
                    village=village,
                    district=district,
                    created_at=now,
                )
                db.add(db_det)
                db.commit()
        except Exception as e:
            print(f"[Alert Engine] DB persistence note: {e}")

            return None

        # 2. Gather recent detections within rolling window (7 days)
        cutoff = now - timedelta(days=self.window_days)
        candidates = []

        try:
            with get_db_context() as db:
                db_records = (
                    db.query(Detection)
                    .filter(
                        Detection.disease == disease,
                        Detection.created_at >= cutoff,
                        Detection.lat.isnot(None),
                        Detection.lon.isnot(None),
                    )
                    .all()
                )
                for r in db_records:
                    candidates.append({"lat": r.lat, "lon": r.lon, "time": r.created_at})
        except Exception as error:
            print(f"[Alert Engine] Detection query failed: {error}")
            return None

        # 3. Count matches within cluster radius (2.0 km)
        nearby_count = 0
        for cand in candidates:
            dist = haversine_distance_km(lat, lon, cand["lat"], cand["lon"])
            if dist <= self.radius_km:
                nearby_count += 1

        # 4. Outbreak Threshold Evaluation
        if nearby_count >= self.threshold_count:
            # Duplicate Alert Prevention: check if recent alert already exists for same disease & district (within 48h)
            recent_alert_cutoff = now - timedelta(hours=48)
            try:
                with get_db_context() as db:
                    existing = (
                        db.query(DiseaseAlert)
                        .filter(
                            DiseaseAlert.disease == disease,
                            DiseaseAlert.district == district,
                            DiseaseAlert.created_at >= recent_alert_cutoff,
                            DiseaseAlert.is_active == True,
                        )
                        .first()
                    )
                    if existing:
                        return None
            except Exception as error:
                print(f"[Alert Engine] Suppression query failed: {error}")
                return None

            alert_id = f"alert-{district.lower()}-{uuid.uuid4().hex[:6]}"
            severity = "High" if nearby_count >= 5 else "Moderate"

            alert = OutbreakAlert(
                alert_id=alert_id,
                disease=disease,
                crop=crop,
                village=f"{village} ({district})",
                cluster_radius_km=self.radius_km,
                detections_count=nearby_count,
                severity=severity,
                timestamp=now,
                message_en=(
                    f"Model alert: {nearby_count} predictions of {crop} {disease} "
                    f"within {self.radius_km} km in {village} ({district}) in the past 7 days. "
                    "Request field confirmation before treatment."
                ),
                message_hi=(
                    f"प्रकोप चेतावनी: {village} ({district}) में पिछले 7 दिनों के भीतर {self.radius_km} किमी के दायरे में "
                    f"{crop} में {disease} के {nearby_count} मॉडल अनुमान हैं। उपचार से पहले खेत में पुष्टि कराएँ।"
                ),
            )

            # 5. Persist Outbreak Alert into DB
            try:
                with get_db_context() as db:
                    db_alert = DiseaseAlert(
                        alert_id=alert.alert_id,
                        disease=disease,
                        crop=crop,
                        village=village,
                        district=district,
                        cluster_radius_km=self.radius_km,
                        detections_count=nearby_count,
                        severity=severity,
                        message_en=alert.message_en,
                        message_hi=alert.message_hi,
                        created_at=now,
                        expires_at=now + timedelta(days=self.window_days),
                        is_active=True,
                    )
                    db.add(db_alert)
                    db.commit()
            except Exception as e:
                print(f"[Alert Engine] Alert DB persistence note: {e}")

                return None

            # 6. Realtime Broadcast via Redis Pub/Sub
            cache_service.publish_event(
                "agrisense:alerts",
                {
                    "alert_id": alert.alert_id,
                    "disease": alert.disease,
                    "crop": alert.crop,
                    "district": district,
                    "count": nearby_count,
                    "message_en": alert.message_en,
                    "message_hi": alert.message_hi,
                },
            )

            # 7. Multi-Channel Notification Dispatch
            notification_dispatcher.broadcast_outbreak_alert(alert)

            return alert

        return None

    def get_active_alerts(self) -> List[OutbreakAlert]:
        """Return durable, unexpired alerts. Let the router report storage failures."""
        now = datetime.utcnow()
        with get_db_context() as db:
            db_alerts = (
                db.query(DiseaseAlert)
                .filter(DiseaseAlert.is_active == True, DiseaseAlert.expires_at > now)
                .order_by(DiseaseAlert.created_at.desc())
                .all()
            )
            return [
                OutbreakAlert(
                    alert_id=a.alert_id,
                    disease=a.disease,
                    crop=a.crop,
                    village=f"{a.village} ({a.district})",
                    cluster_radius_km=a.cluster_radius_km,
                    detections_count=a.detections_count,
                    severity=a.severity,
                    timestamp=a.created_at,
                    message_en=a.message_en,
                    message_hi=a.message_hi,
                )
                for a in db_alerts
            ]


alert_engine = AlertEngine()
