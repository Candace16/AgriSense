# AgriSense Project Comprehensive Audit

**Date:** 2026-11-18  
**Project:** AgriSense – Privacy-Preserving Federated Crop Disease Detection System for Smallholder Farmers  
**Auditor:** Senior Full-Stack, ML & Systems Architecture Review  

---

## 1. Executive Summary

AgriSense is an edge-first, privacy-preserving crop disease detection platform engineered specifically for smallholder farmers in terraced hill farming environments (Uttarakhand pilot: Almora, Tehri, Pauri, Nainital, Chamoli). 

The system utilizes:
- Transfer learning on MobileNetV2 (160×160 input, 38 PlantVillage classes).
- Federated Learning (Flower) with FedAvg and FedProx strategies, Differential Privacy (gradient clipping + Gaussian noise), and Dirichlet non-IID partitioning.
- FastAPI backend serving sub-3.0s p95 latency predictions, bilingual treatment enrichment (organic & chemical), and low false-positive confidence gating.
- Spatial-temporal outbreak surveillance (Haversine clustering: $\ge 3$ detections within 2.0 km / 7 days).
- Bilingual React (TypeScript, Tailwind, i18next) web client with standard and low-literacy "Simple Mode" with voice readouts.

This audit details the state of the codebase, identified gaps, bugs, and a step-by-step resolution plan.

---

## 2. Component-by-Component Audit

### 2.1 Frontend Web App (`agrisense/web`)
- **Status:** Functional UI mockups with bilingual support (Hindi & English), but blocked by TypeScript compile errors and missing live API client.
- **Issues Identified:**
  1. **Build Errors (`npm run build` fails):**
     - `src/api/mockApi.ts`: TS6133 unused parameter errors (`image`, `lang`, `day`).
     - `src/api/mode.ts`: TS2322 type mismatch on line 69 (`useSyncExternalStore` fallback returning `string` instead of `'real' | 'demo'`).
  2. **Missing Real API Client:**
     - `src/api/realApi.ts` is completely missing despite `types.ts` defining `AgriSenseApi`.
     - Frontend pages (`ScanPage`, `DashboardPage`, `SimpleModePage`, `HeatmapPage`, `FLConsolePage`, etc.) import static mock data directly from `src/mocks/*.ts` rather than utilizing the API abstraction.
  3. **PWA & Offline Queue:**
     - `OfflineQueueBar` is a static UI component; no active Service Worker (`sw.js` / `sw.ts`), Web App Manifest, or IndexedDB storage queue exists.
     - Offline browser inference (TensorFlow.js / ONNX) is not yet wired.

### 2.2 Backend & API (`agrisense/api`)
- **Status:** FastAPI structure with endpoints defined, but model loading and database persistence are incomplete.
- **Issues Identified:**
  1. **Model Loading Hazard in `inference.py`:**
     - When no trained model checkpoint exists, `AgriSenseInferenceEngine` falls back to initializing a randomly initialized `MobileNetV2` and serving uniform random predictions. This violates critical safety rules: **an untrained model must never provide agrochemical recommendations to farmers**. A clean `ModelStatus.UNAVAILABLE` must be returned instead.
  2. **In-Memory Storage in `alert_engine.py`:**
     - Outbreak alerts and past detections are stored in an in-memory Python list `self.history = []`. If the backend restarts, all spatial detections and alerts are wiped out.
     - Database connection (PostgreSQL 15 + PostGIS) and Redis caching defined in `docker-compose.yml` are not integrated into `alert_engine.py` or `nodes.py`.
  3. **Notification Adapters:**
     - Only `ConsoleAndLogNotifier` is implemented; Twilio SMS and WhatsApp Business API adapters are stubs.

### 2.3 Machine Learning & Federated Learning (`agrisense/model`, `agrisense/fl`, `agrisense/data`)
- **Status:** Robust architecture scripts; requires execution with actual data or explicit dependency handling.
- **Observations:**
  1. `model.py`, `train.py`, `export_tflite.py`, `evaluate.py`, and `benchmark_latency.py` are properly structured with 2-phase fine-tuning and INT8 quantization logic.
  2. `checkpoints/` contains federated model weight checkpoints (`global_model_round_1.npz`, `global_model_round_2.npz`), but full `.keras` and `.tflite` compiled binaries require dataset execution.
  3. `data/prepare.py` contains perceptual hashing grouped splitting to eliminate near-duplicate leaf frame leakage.
  4. Local environment note: Python 3.14 on Windows does not support TensorFlow 2.x yet; Docker (`Dockerfile.api`, `Dockerfile.fl`) targeting Python 3.10 is the intended execution runtime.

### 2.4 Infrastructure & Docker (`agrisense/infra`)
- **Status:** Docker Compose configuration exists for `db`, `redis`, `api`, `fl-server`, and `fl-simulator`.
- **Issues Identified:**
  1. Frontend container is missing from `docker-compose.yml`.
  2. Health checks for all interdependent containers need verification to ensure smooth zero-downtime startup.

---

## 3. Findings Matrix

| Component | Implemented | Gaps / Defects | Priority |
| :--- | :--- | :--- | :--- |
| **Frontend Build** | React, Tailwind, Lucide icons, i18n | TS unused variable & type assertion errors | Critical |
| **API Integration** | `types.ts`, `mockApi.ts`, `mode.ts` | `realApi.ts` missing; pages bypass API abstraction | Critical |
| **Backend Inference** | Preprocessing, Low FP gating, Knowledge base | Untrained model fallback hazard; model loading hierarchy | Critical |
| **Database & Cache** | Docker PostGIS & Redis config | In-memory persistence; no SQLAlchemy/PostGIS models | High |
| **Spatial Outbreak** | Haversine formula calculation | Persistence, alert deduplication & expiry logic | High |
| **Notifications** | BaseNotifier interface, Console notifier | Twilio SMS & WhatsApp Business adapters missing | Medium |
| **PWA & Offline** | Static OfflineQueueBar UI | Service worker, Web Manifest, IndexedDB queue | High |
| **Bilingual UI** | Hindi & English translation files | Verify complete coverage & dynamic KVK helpline | Medium |
| **Docker & Compose** | Dockerfiles for API & FL, Compose | Add frontend service, complete health checks | Medium |
| **Testing** | Latency benchmark test (`test_latency.py`) | Comprehensive unit and integration test suite | High |
