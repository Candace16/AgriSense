"""AgriSense Outbreak Alerts & Disease Heatmap Router."""

from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from agrisense.api.db.models import Detection
from agrisense.api.db.session import get_db
from sqlalchemy.exc import SQLAlchemyError
from agrisense.api.schemas import OutbreakAlert
from agrisense.api.services.alert_engine import alert_engine

router = APIRouter(prefix="/api/v1", tags=["Alerts and Heatmap"])


@router.get("/alerts", response_model=List[OutbreakAlert])
async def get_outbreak_alerts():
    """Lists current high-confidence regional disease outbreak alerts."""
    try:
        return alert_engine.get_active_alerts()
    except SQLAlchemyError as error:
        raise HTTPException(status_code=503, detail="Alert storage is unavailable.") from error


@router.get("/heatmap")
async def get_disease_heatmap(
    crop: Optional[str] = Query(None, description="Filter by crop name"),
    disease: Optional[str] = Query(None, description="Filter by disease name"),
    days: int = Query(30, ge=1, le=365, description="Time window in days"),
    db: Session = Depends(get_db),
):
    """Returns spatial coordinates and severity for disease heatmap rendering."""
    locations = (Detection.lat, Detection.lon, Detection.village, Detection.crop, Detection.disease)
    query = db.query(*locations, func.count(Detection.id)).filter(
        Detection.created_at >= datetime.utcnow() - timedelta(days=days),
        Detection.lat.isnot(None), Detection.lon.isnot(None), Detection.is_confident.is_(True),
        Detection.status == "success",
    )
    if crop:
        query = query.filter(func.lower(Detection.crop) == crop.lower())
    if disease:
        query = query.filter(func.lower(Detection.disease) == disease.lower())
    rows = query.group_by(*locations).order_by(*locations).all()
    points = [{"id": f"location-{i}", "lat": lat, "lon": lon, "village": village,
               "crop": crop_name, "disease": diagnosis, "count": count}
              for i, (lat, lon, village, crop_name, diagnosis, count) in enumerate(rows)]
    return {"total_active_clusters": len(points), "data_points": points}
