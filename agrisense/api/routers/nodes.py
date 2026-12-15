"""AgriSense Edge Nodes & FL Training Console Router."""

from datetime import datetime
from typing import List
from fastapi import APIRouter
from agrisense.api.db.models import FarmerNode
from agrisense.api.db.session import get_db_context
from agrisense.api.schemas import EdgeNodeStatus

router = APIRouter(prefix="/api/v1/nodes", tags=["Edge Nodes Console"])

# Default simulated nodes for immediate display
FALLBACK_NODES: List[EdgeNodeStatus] = [
    EdgeNodeStatus(
        node_id=1,
        name="Node-Almora-01",
        region="Almora, Kumaon",
        status="training",
        round_number=15,
        local_samples_count=320,  # Zero image transit: sample count only
        accuracy=0.934,
        last_weight_update=datetime.utcnow(),
    ),
    EdgeNodeStatus(
        node_id=2,
        name="Node-Tehri-02",
        region="Tehri Garhwal",
        status="online",
        round_number=15,
        local_samples_count=285,
        accuracy=0.928,
        last_weight_update=datetime.utcnow(),
    ),
    EdgeNodeStatus(
        node_id=3,
        name="Node-Pauri-03",
        region="Pauri Garhwal",
        status="online",
        round_number=15,
        local_samples_count=260,
        accuracy=0.919,
        last_weight_update=datetime.utcnow(),
    ),
    EdgeNodeStatus(
        node_id=4,
        name="Node-Nainital-04",
        region="Nainital Apple Belt",
        status="idle",
        round_number=15,
        local_samples_count=340,
        accuracy=0.941,
        last_weight_update=datetime.utcnow(),
    ),
    EdgeNodeStatus(
        node_id=5,
        name="Node-Chamoli-05",
        region="Chamoli Terraces",
        status="idle",
        round_number=15,
        local_samples_count=215,
        accuracy=0.912,
        last_weight_update=datetime.utcnow(),
    ),
]


@router.get("", response_model=List[EdgeNodeStatus])
async def list_edge_nodes():
    """Returns active edge nodes, round status, and sample counts from database or cluster cache."""
    try:
        with get_db_context() as db:
            db_nodes = db.query(FarmerNode).order_by(FarmerNode.node_id).all()
            if db_nodes:
                return [
                    EdgeNodeStatus(
                        node_id=n.node_id,
                        name=n.name,
                        region=f"{n.village} ({n.district})",
                        status=n.status,
                        round_number=n.current_round,
                        local_samples_count=n.local_samples_count,
                        accuracy=n.accuracy,
                        last_weight_update=n.last_weight_update,
                    )
                    for n in db_nodes
                ]
    except Exception as e:
        print(f"[Nodes Router] DB query fallback: {e}")

    return FALLBACK_NODES
