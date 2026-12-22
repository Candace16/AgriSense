"""AgriSense FastAPI Main Service.

Inference backend for privacy-preserving crop disease detection.
Serves predictions, localized organic & chemical treatment advice,
disease heatmaps, federated edge node status, model health diagnostics, and real-time alerts.
"""

from contextlib import asynccontextmanager
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

try:
    from dotenv import load_dotenv

    project_dir = Path(__file__).resolve().parents[2]
    load_dotenv(project_dir / ".env")
    load_dotenv(project_dir / "agrisense" / ".env")
except ImportError:
    pass

from agrisense.api.db.session import check_db_health, init_db
from agrisense.api.routers import accounts, alerts, health, nodes, predict, regional, stream
from agrisense.api.services.cache import cache_service
from agrisense.api.services.inference import inference_engine
from agrisense.api.services.knowledge import knowledge_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Service startup and graceful shutdown."""
    print("[AgriSense Gateway] Initializing database, services, and knowledge bases...")
    try:
        init_db()
    except Exception as e:
        print(f"[AgriSense Gateway] Database init warning: {e}")
    knowledge_service.reload()
    inference_engine.reload()
    yield
    print("[AgriSense Gateway] Shutting down service.")


app = FastAPI(
    title="AgriSense Inference & FL Coordination API",
    description=(
        "Privacy-preserving crop disease detection backend powered by Federated Learning. "
        "Built for smallholder farmers with bilingual English/Hindi support, "
        "low false positive confidence gating, and real-time outbreak surveillance."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Cross-Origin Resource Sharing with environment override
DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost",
    "https://localhost",
    "capacitor://localhost",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

raw_origins = os.getenv("ALLOWED_ORIGINS")
if raw_origins is not None and raw_origins.strip():
    origins = [
        origin.strip()
        for origin in raw_origins.split(",")
        if origin.strip() and origin.strip() != "*"
    ]
else:
    origins = list(DEFAULT_ALLOWED_ORIGINS)

# Strictly exclude wildcard in all environments
origins = [origin for origin in origins if origin != "*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(accounts.router)
app.include_router(predict.router)
app.include_router(nodes.router)
app.include_router(alerts.router)
app.include_router(regional.router)
app.include_router(health.router)
app.include_router(stream.router)


@app.get("/health", tags=["Health"])
@app.get("/api/v1/health", tags=["Health"])
async def health_check():
    """Liveness probe reporting backend components health."""
    db_health = check_db_health()
    return {
        "status": "healthy" if db_health.get("status") != "unhealthy" else "degraded",
        "service": "AgriSense Inference API",
        "p95_sla_target": "<3.0s",
        **inference_engine.readiness(),
        "database": db_health,
        "redis_connected": cache_service.is_redis_connected,
        "federated_nodes_supported": 5,
        "supported_languages": ["en", "hi"],
    }


@app.get("/ready", tags=["Health"])
async def model_readiness():
    info = inference_engine.readiness()
    return JSONResponse(info, status_code=200 if info["model_loaded"] else 503)


@app.get("/", tags=["Root"])
async def root():
    return {
        "name": "AgriSense API",
        "docs_url": "/docs",
        **inference_engine.readiness(),
    }
