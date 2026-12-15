# AgriSense Comprehensive Implementation Plan

> Historical planning or claims record. See [Phase 1 stabilization](PHASE1_IMPLEMENTATION_PLAN.md) for current behavior and verification. Real-mode requests do not fall back to Demo, and Real scans upload the image to FastAPI. Historical performance and pilot claims require supporting evidence before release.

**Objective:** Finalize, integrate, test, and package the AgriSense system into a fully production-grade, deployment-ready solution.

---

## Phase 1: Frontend TypeScript Fixes & Build Verification
1. Fix `src/api/mockApi.ts`: Prefix or utilize unused parameters (`image`, `lang`, `day`).
2. Fix `src/api/mode.ts`: Correct the `useSyncExternalStore` fallback return type.
3. Validate and run `npm run build` until 0 TypeScript/ESLint errors remain.

## Phase 2: Frontend-to-Backend Integration
1. Implement `web/src/api/realApi.ts`:
   - Full implementation of `AgriSenseApi` from `web/src/api/types.ts`.
   - Multipart image upload to `POST /api/v1/predict` with `FormData`.
   - Bilingual support (`lang: "en" | "hi"`).
   - Endpoints: `/predict`, `/feedback`, `/alerts`, `/heatmap`, `/nodes`, `/health`, `/stream/events`, `/ws/detections`.
   - Timeout and resilient fallback to demo mode on network drop.
   - Configurable API URL via `import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'`.
2. Connect `api/index.ts` selector to switch dynamically between `realApi` and `mockApi`.
3. Update key pages (`ScanPage`, `DashboardPage`, `SimpleModePage`, `HeatmapPage`, `FLConsolePage`, `ModelHealthPage`, `FieldHistoryPage`) to consume the active `api` instance.

## Phase 3: Backend Inference Safety & Model Loading Hierarchy
1. Update `agrisense/api/services/inference.py`:
   - Enforce strict loading hierarchy:
     1. Federated Keras model (`models/federated_mobilenetv2.keras`)
     2. Centralized Keras model (`models/centralized_mobilenetv2.keras`)
     3. Quantized TFLite model (`models/agrisense_quantized.tflite`)
     4. Safe fallback: Return `InferenceStatus.MODEL_UNAVAILABLE` with an informative message.
   - **Crucial Rule:** Never silently initialize an untrained model to serve randomized diagnosis.
   - Retain 0.65 confidence threshold and 0.04 top-1/top-2 ambiguity gating.

## Phase 4: Database & Redis Persistence Layer
1. Create database schema models using SQLAlchemy (`agrisense/api/db/models.py`):
   - `Detection`: Leaf scan records, prediction metadata, GPS lat/lon, confidence, status.
   - `FarmerNode`: Edge node telemetry for the 5 Uttarakhand districts.
   - `DiseaseAlert`: Spatial outbreak incidents.
   - `Feedback`: Agronomist & farmer label corrections.
   - `FederatedRound`: FL round telemetry, convergence metrics.
   - `ModelMetrics`: ECE, p95 latency, Top-1 accuracy records.
2. Implement async database session manager (`agrisense/api/db/session.py`) with PostgreSQL/PostGIS support and transparent local SQLite / in-memory fallback for standalone execution.
3. Implement Redis caching and pub/sub client with graceful in-memory fallback (`agrisense/api/services/cache.py`).

## Phase 5: Spatial Outbreak Detection & Notification Adapters
1. Enhance `agrisense/api/services/alert_engine.py`:
   - Outbreak threshold: $\ge 3$ detections of identical disease within 2.0 km within a 7-day rolling window.
   - Persistent storage via DB session.
   - Deduplication and alert expiration.
   - Uttarakhand district boundaries (Almora, Tehri, Pauri, Nainital, Chamoli).
2. Complete notification system:
   - `TwilioSMSNotifier`: Dispatch SMS alerts to enrolled farmers.
   - `WhatsAppNotifier`: Meta WhatsApp Cloud API template adapter.
   - Safe sandbox logging when credentials are absent.

## Phase 6: PWA Offline-First Architecture
1. Add Web App Manifest (`web/public/manifest.json`).
2. Add Service Worker (`web/src/service-worker.ts` / `sw.js`) for static asset caching.
3. Implement IndexedDB scan queue (`web/src/utils/offlineQueue.ts`):
   - Store offline photo scans with timestamps, GPS location, and selected crop.
   - Automatically synchronize with `POST /api/v1/predict` when network connectivity resumes.
4. Document the client-side ONNX/TFJS web inference pipeline and requirements.

## Phase 7: Bilingual & Low-Literacy Usability
1. Audit and complete Hindi translations for all alert notifications, disease names, and instructions.
2. Dynamic KVK (Krishi Vigyan Kendra) helpline contact card mapped to selected district.
3. Enhanced SpeechSynthesis voice narration with pause/resume and rate control.

## Phase 8: Docker Infrastructure & Verification
1. Add `web` client service in `agrisense/infra/docker-compose.yml`.
2. Add `Dockerfile.web` for production static nginx serving.
3. Verify inter-container networking, healthchecks, and environment templates.

## Phase 9: Automated Testing & Comprehensive Documentation
1. Create backend pytest suite (`agrisense/api/tests/`):
   - Model loading tests.
   - Low false positive gating tests.
   - Outbreak spatial clustering tests.
   - Knowledge base bilingual translation tests.
   - Database persistence tests.
2. Frontend testing and build verification.
3. Author full documentation suite (`SETUP_GUIDE.md`, `API_DOCUMENTATION.md`, `ML_PIPELINE.md`, `FEDERATED_LEARNING.md`, `PRIVACY_SECURITY.md`, `DEPLOYMENT_GUIDE.md`, `TEST_REPORT.md`, `FINAL_COMPLETION_REPORT.md`).
