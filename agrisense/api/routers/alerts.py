"""AgriSense Outbreak Alerts & Disease Heatmap Router."""

from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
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
    days: int = Query(30, description="Time window in days"),
):
    """Returns spatial coordinates and severity for disease heatmap rendering."""
    # Sample points representing the Uttarakhand pilot valley
    heatmap_points = [
        {"id": "pt-1", "lat": 29.4727, "lon": 79.6473, "village": "Mukteshwar", "crop": "Apple", "disease": "Apple Scab", "severity": 0.85, "count": 6},
        {"id": "pt-2", "lat": 29.4350, "lon": 79.5580, "village": "Ramgarh", "crop": "Potato", "disease": "Late Blight", "severity": 0.92, "count": 8},
        {"id": "pt-3", "lat": 29.6000, "lon": 79.6600, "village": "Almora Rural", "crop": "Tomato", "disease": "Early Blight", "severity": 0.65, "count": 3},
        {"id": "pt-4", "lat": 30.3800, "lon": 78.4800, "village": "Chamba, Tehri", "crop": "Corn (Maize)", "disease": "Common Rust", "severity": 0.70, "count": 4},
        {"id": "pt-5", "lat": 30.1400, "lon": 78.7800, "village": "Pauri Hills", "crop": "Tomato", "disease": "Late Blight", "severity": 0.88, "count": 5},
    ]

    if crop:
        heatmap_points = [p for p in heatmap_points if crop.lower() in p["crop"].lower()]
    if disease:
        heatmap_points = [p for p in heatmap_points if disease.lower() in p["disease"].lower()]

    return {
        "region": "Uttarakhand Pilot Zone",
        "total_active_clusters": len(heatmap_points),
        "data_points": heatmap_points,
    }
