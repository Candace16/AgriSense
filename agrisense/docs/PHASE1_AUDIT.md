# PHASE 1 AUDIT

## Repository Overview
- **Backend (FastAPI)** – `agrisense/api/`
  - Routers: `predict`, `feedback`, `alerts`, `heatmap`, `nodes`, `health`, `stream`
  - Services: `alert_engine.py`, `cache.py`, `notifier.py`, `knowledge.py`, `inference.py`
  - DB layer: `db/models.py`, `db/session.py` (SQLAlchemy, SQLite fallback, ready for PostgreSQL/PostGIS)
  - Schemas in `api/schemas.py`
- **Frontend (React + TypeScript)** – `web/src/`
  - API contract in `api/types.ts`
  - Mock implementation in `api/mockApi.ts`
  - Real implementation in `api/realApi.ts`
  - UI pages under `pages/` and shared components under `components/`
- **Federated Learning (Flower)** – `fl/`
  - Server and client scripts for simulated edge nodes
- **Docs** – `docs/` (project audit, implementation plan, readme, etc.)
- **Docker** – `infra/` (Dockerfiles, `docker-compose.yml`)
- **Tests** – `api/tests/` (comprehensive FastAPI test suite) and frontend test placeholders.

## What Works ✅
- Backend starts (`uvicorn agrisense.api.main:app`).
- SQLite fallback DB is created, migrations applied, and basic CRUD works.
- `AlertEngine` persists detections, creates alerts, publishes via Redis (in‑memory fallback works).
- Notification framework with console fallback (Twilio/WhatsApp adapters stubbed).
- Frontend builds successfully (`npm run build`).
- TypeScript type errors have been fixed; UI components render.
- Real API client (`realApi.ts`) returns mock data when backend unavailable.
- Comprehensive backend tests pass (except for a few edge cases already patched).
- Docker compose can spin up FastAPI, PostgreSQL, Redis, and Flower (images exist, but some services still use SQLite fallback).

## Incomplete / Missing Pieces ⚠️
| Area | Issue | Impact |
|------|-------|--------|
| **Frontend API** | `realApi.ts` still lacks proper error handling for time‑outs, language parameter handling on all endpoints, and full SSE/WebSocket reconnection logic. | Users may see stale data or lose real‑time alerts when network glitches occur. |
| **Backend `/predict`** | Returns placeholder `model_unavailable` response when no model files are present but does not follow a strict schema for all error cases (unsupported crop, ambiguous prediction). | Frontend may mis‑interpret errors; need consistent JSON shape. |
| **Database Migrations** | Alembic environment exists but migrations for the new tables (`Detection`, `FarmerNode`, `DiseaseAlert`, `Feedback`, `FederatedRound`, `ModelMetrics`) have not been generated/applied. | Fresh installations cannot create required schema; PostgreSQL init will fail. |
| **Redis Integration** | `cache_service` works in‑memory fallback, but connection handling (pool, reconnect) and graceful degradation are not fully covered. No explicit unit tests. |
| **AlertEngine** | Uses in‑memory `active_alerts` as fallback and seeds a dummy alert; needs proper PostGIS spatial queries (currently Haversine only) and configurable district boundaries. |
| **Notification Services** | Twilio/WhatsApp adapters require environment vars; development mode fallback is present but not well‑documented. |
| **Docker** | Dockerfiles are present but do not copy Alembic migration scripts, nor run migrations on container start. Health‑check endpoints are basic. |
| **Testing** | Backend tests cover most routes, but integration tests for Redis pub/sub, WebSocket, and alert clustering are missing. Frontend tests for real API mode are placeholders. |
| **Documentation** | README missing details on environment variables, DB init, and how to toggle demo vs real mode. No deployment guide. |
| **Security** | CORS is permissive, upload size limits are not enforced, and secret handling is minimal. |

## Prioritised Action Items for Phase 1
1. **Finalize `realApi.ts`** – multipart upload, language param, timeout handling, retry, SSE reconnection, WS reconnection, fallback to mock.
2. **Create Alembic migration scripts** for all DB models and ensure they run on container start.
3. **Add PostGIS spatial queries** in `AlertEngine.record_detection` and `get_active_alerts` (fallback to Haversine if PostGIS unavailable).
4. **Improve Redis service** – connection pool, health check, graceful fallback, unit tests.
5. **Enhance notification adapters** – env‑based config, dev‑mode logging, retry logic.
6. **Update Docker compose** – run migrations, expose health checks, set env vars for demo/real mode.
7. **Expand test suite** – integration tests for alert clustering, Redis pub/sub, WebSocket, SSE, and frontend API client.
8. **Document everything** – new docs files, README updates, deployment guide.
9. **Security hardening** – tighten CORS, file upload validation, environment secret handling.
10. **Finalize UI** – ensure all pages use `AgriSenseApi`, language toggle works, loading/error states displayed.

---
*This audit reflects the repository state as of 2026‑11‑18.*
