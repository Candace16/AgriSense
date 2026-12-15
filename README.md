# AgriSense — Crop Disease Detection with Federated Learning

AgriSense is an edge-oriented, privacy-preserving crop disease detection and outbreak surveillance platform with bilingual **English (`en`)** and **Hindi (`hi`)** interfaces. It combines MobileNetV2 transfer learning (38 PlantVillage classes), Flower-based federated learning with differential privacy, a FastAPI inference & spatial-alert backend, and a React + Capacitor web/Android client.

> [!NOTE]
> **Real vs. Demo inference:** In **Real** mode, the web and Android clients upload the selected leaf image to the configured FastAPI server (`VITE_API_URL`) for analysis; they do not execute the current model on-device. **Demo** mode uses labeled local examples without uploading images. A compatible trained model release must be loaded (`AGRISENSE_MODEL_RELEASE`) for real diagnoses.

---

## Repository Layout

```text
.
├── agrisense/
│   ├── api/                 # FastAPI backend (/predict, /nodes, /alerts, /health, /ready, /stream)
│   ├── data/                # PlantVillage preparation, grouping, leaf-identity review & field pilot tools
│   ├── docs/                # Architecture, Keras release, PlantVillage prep & training infrastructure docs
│   ├── fl/                  # Flower FL server, DP/Non-IID clients, checkpointed strategies & 5-node simulator
│   ├── infra/               # Docker Compose (PostGIS, Redis, FastAPI, Flower) & environment template
│   ├── knowledge/           # Bilingual (EN/HI) organic & chemical treatment knowledge base (diseases.json)
│   ├── ml/                  # Dataset preparation compatibility scripts
│   ├── model/               # MobileNetV2 model, 2-phase training, evaluation, TFLite export & release builder
│   ├── notebooks/           # Training notebook (agrisense_training.ipynb)
│   ├── semantic_leaf/       # Leaf detector module & tests
│   ├── web/                 # React 19 + TypeScript + Vite + Tailwind + Capacitor Android app
│   └── requirements.txt     # Core Python dependencies
├── artifacts/
│   └── pretrained/          # Approved MobileNetV2 ImageNet weights provenance & SHA-256 checksum
├── docs/                    # OOD, image-validity, field dataset pipeline, collection protocol & readiness audits
├── field_pilot/             # Empty JSONL collection templates & intake README
└── models/                  # Benchmark & model health JSON metrics
```

---

## Core Capabilities

- **Deep Learning & Safety Gating (`agrisense/model`, `agrisense/api`):**
  - 38-class MobileNetV2 (`160×160` RGB) with two-stage training (frozen classifier head + fine-tuning) and SHA-256 verified release bundles (`agrisense/docs/KERAS_RELEASE.md`).
  - Confidence threshold (`0.65`) and top-two margin (`0.04`) gating, verified validation-support checks, and optional crop-hint consistency validation before returning treatment advice.
- **Federated Learning (`agrisense/fl`):**
  - Flower `FedAvg` and `FedProx` aggregation strategies, Dirichlet non-IID client partitioning, and local differential privacy (gradient clipping + Gaussian noise) across simulated Uttarakhand edge cluster nodes.
- **Spatial Outbreak Surveillance & Bilingual Knowledge (`agrisense/api`, `agrisense/knowledge`):**
  - FastAPI service with PostgreSQL/PostGIS support in Docker and automatic SQLite fallback (`agrisense.db`) for local development, Redis caching, Haversine outbreak clustering, and bilingual EN/HI treatment guidance.
- **Web & Mobile Client (`agrisense/web`):**
  - React + TypeScript + Vite frontend with `i18next` (`en`/`hi`), Leaflet regional heatmap, FL console, model health views, Simple Mode, and Capacitor Android project (`agrisense/web/android`).

---

## Quickstart

### 1. Python Environment & API Dependencies

From the repository root:

```bash
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r agrisense/requirements.txt
```

For the Windows isolated TensorFlow training & frozen Keras release workflow, see [`agrisense/docs/TRAINING_INFRASTRUCTURE.md`](agrisense/docs/TRAINING_INFRASTRUCTURE.md) and [`agrisense/docs/KERAS_RELEASE.md`](agrisense/docs/KERAS_RELEASE.md).

### 2. Run the FastAPI Backend

```bash
uvicorn agrisense.api.main:app --reload --port 8000
```

- Interactive API docs: `http://localhost:8000/docs`
- Liveness & readiness probes: `GET /health` (or `/api/v1/health`) and `GET /ready` (returns `200` when a verified model release is loaded, `503` otherwise)

### 3. Run the 5-Node Federated Learning Simulation

```bash
python -m agrisense.fl.simulate --nodes 5 --rounds 3 --strategy fedavg
```

### 4. Run the Web Client

From `agrisense/web`:

```bash
cd agrisense/web
npm ci
npm run dev
```

Verify `VITE_API_URL` in `.env.development` / `.env.mobile` / `.env.production` before submitting **Real**-mode images.

### 5. Run Full Stack with Docker Compose

From `agrisense/infra`:

```bash
cd agrisense/infra
docker-compose up --build
```

This starts:
- **PostGIS** (`localhost:5432`) — spatial storage
- **Redis** (`localhost:6379`) — cache & alert queue
- **FastAPI** (`localhost:8000`) — inference API
- **Flower Server** (`localhost:8080`) & **5-Node Simulator** — federated coordination & simulation

---

## Tests & Verification

- **API tests:**
  ```bash
  pytest agrisense/api/tests -v
  ```
- **Dataset preparation tests:**
  ```bash
  python -m unittest discover -s agrisense/data/tests -v
  ```
- **Model preflight tests:**
  ```bash
  python -m unittest discover -s agrisense/model/tests -v
  ```
- **Web lint & tests (from `agrisense/web`):**
  ```bash
  npm run lint
  npm test
  ```

---

## Documentation

- [`agrisense/README.md`](agrisense/README.md) — package overview & quickstart
- [`agrisense/docs/architecture.md`](agrisense/docs/architecture.md) — system architecture & security properties
- [`agrisense/docs/KERAS_RELEASE.md`](agrisense/docs/KERAS_RELEASE.md) — frozen Keras release contract & local serving
- [`agrisense/docs/PLANTVILLAGE_PREPARATION.md`](agrisense/docs/PLANTVILLAGE_PREPARATION.md) — reproducible PlantVillage split preparation
- [`agrisense/docs/PLANTVILLAGE_LEAF_IDENTITY_REVIEW.md`](agrisense/docs/PLANTVILLAGE_LEAF_IDENTITY_REVIEW.md) — leaf identity review & v2 candidate split
- [`agrisense/docs/TRAINING_INFRASTRUCTURE.md`](agrisense/docs/TRAINING_INFRASTRUCTURE.md) — training runtime & evaluation contract
- [`docs/PRODUCTION_READINESS_AUDIT.md`](docs/PRODUCTION_READINESS_AUDIT.md) — production readiness audit
- [`docs/PHASE_5_FIELD_DATASET_PIPELINE.md`](docs/PHASE_5_FIELD_DATASET_PIPELINE.md) & [`docs/PHASE_6_FIELD_COLLECTION_PROTOCOL.md`](docs/PHASE_6_FIELD_COLLECTION_PROTOCOL.md) — independent field pilot data pipeline & protocol

---

## Note on Excluded Artifacts

Raw datasets (`agrisense/data/raw/`, `agrisense/ml/data/`, `ml/data/`), generated per-file manifests (`manifest.jsonl`), local CPython/virtualenv runtimes, SQLite databases (`*.db`), and binary model weights/checkpoints (`*.keras`, `*.h5`, `*.tflite`, `*.npz`, `checkpoints/`, `runs/`, `models/releases/`) are excluded via [`.gitignore`](.gitignore). Follow the preparation, training, and release guides above to reproduce them locally.
