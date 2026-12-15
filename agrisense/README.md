# AgriSense: Privacy-Preserving Crop Disease Detection System

AgriSense is a crop disease detection and monitoring application with English and Hindi interfaces.

**Real scans upload the selected leaf photograph to the configured FastAPI server for analysis.** A compatible trained model must be installed for real diagnoses. The web and Android apps do not run the current model on-device. Demo mode uses labeled local examples without uploading the selected image. The separate Flower training code exchanges model updates and metrics.

See the [Phase 1 implementation checklist](docs/PHASE1_IMPLEMENTATION_PLAN.md) for verified behavior and remaining release requirements.

---

## Repository Structure

```
agrisense/
├── fl/                 # Federated Learning (Flower)
│   ├── server.py       # FedAvg / FedProx aggregation server
│   ├── client.py       # NumPyClient with Differential Privacy & Non-IID local training
│   ├── strategy.py     # Checkpointed FedAvg and FedProx strategies
│   └── simulate.py     # 5-node local edge simulation script
├── model/              # Deep Learning Model
│   ├── model.py        # MobileNetV2 transfer learning architecture (38 classes)
│   ├── train.py        # 2-phase training (frozen base + fine-tuning)
│   ├── export_tflite.py# INT8 post-training quantization & benchmark
│   └── evaluate.py     # Accuracy, calibration (ECE), and p95 latency test
├── api/                # FastAPI Inference Backend
│   ├── main.py         # App factory, CORS, and lifecycle
│   ├── schemas.py      # Pydantic schemas
│   ├── services/       # Inference engine, alert engine, knowledge service
│   ├── routers/        # /predict, /feedback, /nodes, /alerts, /heatmap, /stream
│   └── tests/          # test_latency.py (validates p95 < 3.0s SLA)
├── knowledge/          # Bilingual Disease & Treatment Knowledge Base
│   └── diseases.json   # Organic & chemical dosages, timing, precautions (EN & HI)
├── infra/              # Deployment Infrastructure
│   ├── docker-compose.yml # PostGIS, Redis, FastAPI, Flower Server & Simulator
│   ├── Dockerfile.api  # API container
│   ├── Dockerfile.fl   # Flower coordinator container
│   └── .env.example    # Environment variables template
├── docs/               # Architecture & Pilot Specifications
│   ├── architecture.md # Mermaid architecture & security properties
│   └── pilot_notes.md  # Uttarakhand pilot notes & Real vs Simulated breakdown
└── requirements.txt
```

---

## Quickstart

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Run the 5-Node Federated Learning Simulation
```bash
python -m agrisense.fl.simulate --nodes 5 --rounds 3 --strategy fedavg
```

### 3. Run the FastAPI Inference Backend
```bash
uvicorn agrisense.api.main:app --reload --port 8000
```
Interactive API docs will be live at `http://localhost:8000/docs`. For the verified frozen checkpoint, see the [Keras release setup and readiness instructions](docs/KERAS_RELEASE.md).

### 4. Execute the Latency SLA Benchmark Test
```bash
pytest agrisense/api/tests/test_latency.py -v
```

### 5. Launch Full Stack with Docker Compose
```bash
cd agrisense/infra
docker-compose up --build
```
This spins up:
- **PostGIS** (`localhost:5432`): Spatial detection storage and GIS indices.
- **Redis** (`localhost:6379`): Cache and alert queue.
- **FastAPI** (`localhost:8000`): Inference API. Runtime latency requires a loaded model and a benchmark on the target stack.
- **Flower Server** (`localhost:8080`): FedAvg / FedProx coordinator.
- **5-Node Simulation**: Federated edge training container.

### 6. Run the web client

From the `agrisense/web` directory with Node.js 24, run `npm ci`, `npm run dev`, and `npm test`. Verify `VITE_API_URL` points to the intended API before submitting any Real-mode photo. Use the scan page to select Real or Demo. The mobile web bundle still requires separate Capacitor and device verification.

### Prepare the local PlantVillage split

See the [PlantVillage preparation guide](docs/PLANTVILLAGE_PREPARATION.md) for the versioned, manifest-only workflow, reproduction commands, and grouping rules. Preparation does not train a model.
