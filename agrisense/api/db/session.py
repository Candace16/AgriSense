"""AgriSense Database Session Manager.

Supports PostgreSQL 15 / PostGIS in Docker production,
with transparent automatic SQLite fallback for local development and standalone testing.
"""

from contextlib import contextmanager
import os
from typing import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from agrisense.api.db.models import Base, FarmerNode

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./agrisense.db")

# Normalize postgresql:// url if passed with async driver
if DATABASE_URL.startswith("postgresql+asyncpg://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg2://")

is_sqlite = DATABASE_URL.startswith("sqlite")

connect_args = {"check_same_thread": False} if is_sqlite else {}

try:
    engine = create_engine(
        DATABASE_URL,
        connect_args=connect_args,
        pool_pre_ping=True,
    )
    # Test connection
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    print(f"[AgriSense Database] Successfully connected to: {DATABASE_URL.split('@')[-1] if '@' in DATABASE_URL else DATABASE_URL}")
except Exception as e:
    print(f"[AgriSense Database] Primary DB connection failed ({e}). Falling back to local SQLite: sqlite:///./agrisense.db")
    DATABASE_URL = "sqlite:///./agrisense.db"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db() -> None:
    """Creates all database tables and seeds initial edge nodes if empty."""
    Base.metadata.create_all(bind=engine)

    # Seed 5 Uttarakhand Edge Nodes if table is empty
    with get_db_context() as db:
        if db.query(FarmerNode).count() == 0:
            initial_nodes = [
                FarmerNode(node_id=1, name="Almora Cluster Node", village="Matela / Kosi Valley", district="Almora", status="online", local_samples_count=320, current_round=15, accuracy=0.934),
                FarmerNode(node_id=2, name="Tehri Hill Node", village="Chamba / Ranichauri", district="Tehri", status="training", local_samples_count=285, current_round=15, accuracy=0.928),
                FarmerNode(node_id=3, name="Pauri Valley Node", village="Srinagar Terraced Basin", district="Pauri", status="idle", local_samples_count=260, current_round=15, accuracy=0.919),
                FarmerNode(node_id=4, name="Nainital Fruit Belt", village="Mukteshwar / Ramgarh", district="Nainital", status="online", local_samples_count=340, current_round=15, accuracy=0.941),
                FarmerNode(node_id=5, name="Chamoli Alpine Node", village="Gopeshwar / Joshimath", district="Chamoli", status="idle", local_samples_count=215, current_round=15, accuracy=0.912),
            ]
            db.add_all(initial_nodes)
            db.commit()
            print("[AgriSense Database] Initialized 5 Uttarakhand edge nodes in database.")


def get_db() -> Generator[Session, None, None]:
    """FastAPI Dependency for database session management."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def get_db_context() -> Generator[Session, None, None]:
    """Context manager for non-FastAPI database access (e.g. background alerts)."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_health() -> dict:
    """Verifies database responsiveness."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "healthy", "engine": engine.name, "url": str(engine.url)}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}
