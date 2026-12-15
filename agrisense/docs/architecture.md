# AgriSense: Architecture Specification & Data Flow

AgriSense separates server-side photo inference from the local-data Flower training workflow. The current Real scan uploads the selected image to FastAPI. Demo runs with local example data.

## System Architecture

```mermaid
flowchart TD
    subgraph Edge_Layer["Edge Nodes (Uttarakhand Farming Clusters)"]
        direction TB
        Node1["Edge Node 1: Almora\n(Local Leaf Photos & Weights)"]
        Node2["Edge Node 2: Tehri\n(Local Leaf Photos & Weights)"]
        Node3["Edge Node 3: Pauri\n(Local Leaf Photos & Weights)"]
        Node4["Edge Node 4: Nainital\n(Local Leaf Photos & Weights)"]
        Node5["Edge Node 5: Chamoli\n(Local Leaf Photos & Weights)"]
    end

    subgraph FL_Coordinator["Federated Learning Core (Flower)"]
        direction TB
        FL_Server["Flower Server (flwr)\nStrategy: FedAvg / FedProx\nAggregation & Checkpointing"]
        Checkpoints[("Global Model Checkpoints\n(.npz / .keras)")]
        TFLite_Export["TFLite Converter & Quantizer\n(INT8 Post-Training Calibration)"]
        FL_Server --> Checkpoints --> TFLite_Export
    end

    subgraph Backend_Services["Backend Infrastructure (Cloud / Regional Edge)"]
        direction TB
        API["FastAPI Inference Service\n(Preprocessing, Top-3 Predictions,\nMobileNetV2 when a compatible model is installed)"]
        LowFP["Low False Positive Engine\n(Confidence Gating >= 0.65,\nAmbiguity & Retake Trigger)"]
        KB[("Knowledge Base\n(Bilingual EN / HI\nOrganic & Chemical Rx)")]
        Alerts["Spatial Outbreak Engine\n(Haversine Clustering:\n>= 3 Cases in 2km / 7 Days)"]
        DB[("PostgreSQL + PostGIS\n(Spatial Detections, Heatmap)")]
        RedisCache[("Redis 7\n(Alert Queues & Realtime Cache)")]
        WS_Broker["WebSocket & SSE Server\n(Realtime Push Channel)"]
        
        API --> LowFP
        API --> KB
        API --> Alerts
        Alerts --> DB
        Alerts --> RedisCache
        Alerts --> WS_Broker
    end

    subgraph Farmer_Client["Client Experience"]
        direction TB
        MobilePWA["Bilingual Web and Android App\n(Hindi & English UI)"]
        AudioAlerts["Low-Literacy Mode\n(Voice Alerts & Large Icons)"]
        HeatmapUI["Disease Outbreak Heatmap"]
        FeedbackLoop["Agronomist & Farmer Feedback\n(Label Correction Loop)"]
    end

    %% Communication Flows
    Node1 -- "Local Weight Updates Only\n(Images Stay On Device)" --> FL_Server
    Node2 -- "Weight Updates" --> FL_Server
    Node3 -- "Weight Updates" --> FL_Server
    Node4 -- "Weight Updates" --> FL_Server
    Node5 -- "Weight Updates" --> FL_Server

    TFLite_Export -. "Exported Model" .-> API
    TFLite_Export -. "Distribute Lightweight Model" .-> Edge_Layer

    MobilePWA -- "Upload Leaf Photo / Camera Capture" --> API
    WS_Broker -- "Push Detections & Alerts" --> MobilePWA
    MobilePWA --> AudioAlerts
    MobilePWA --> HeatmapUI
    FeedbackLoop -- "Queue Corrections for Next FL Round" --> Edge_Layer
```

## Current behavior and planned connections

- Real scans transmit photo bytes to the configured FastAPI server. Demo examples do not upload images.
- Flower training uses local client data and exchanges model updates and metrics. The diagram includes intended deployment flows, including model distribution and live alert delivery.
- Confidence gating is part of the server prediction path. The web treatment panel also requires a confident disease result and backend treatment fields.
- Production inference location, image retention, offline sync, and privacy guarantees remain deployment decisions.
