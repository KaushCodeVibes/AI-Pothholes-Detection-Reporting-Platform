# RoadDefect OS — AI Pothole Detection & Municipal Escalation Platform

[![Python](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12%20%7C%203.13-3776AB.svg?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688.svg?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19.x-61DAFB.svg?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.x-EE4C2C.svg?style=flat&logo=pytorch&logoColor=white)](https://pytorch.org/)
[![Ultralytics YOLO](https://img.shields.io/badge/YOLO-v8%20%7C%20v11%20%7C%20YOLO26s-00FFFF.svg?style=flat&logo=yolo&logoColor=black)](https://github.com/ultralytics/ultralytics)
[![PostgreSQL PostGIS](https://img.shields.io/badge/Database-PostgreSQL%20%2B%20PostGIS%20%7C%20SQLite-336791.svg?style=flat&logo=postgresql&logoColor=white)](https://postgis.net/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4.x-38B2AC.svg?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

**RoadDefect OS** is an end-to-end computer vision and civic intelligence platform engineered to automate road surface hazard detection from vehicle dashcam video streams. The platform synchronizes raw video frames with GPS telemetry, performs deep learning object detection (YOLO), tracks defects across consecutive frames using ByteTrack, clusters spatial occurrences with Haversine deduplication, and orchestrates an immutable municipal grievance workflow with automated 24-hour SLA escalation.

---

## Table of Contents
- [Executive Overview](#executive-overview)
- [Problem Statement & Motivation](#problem-statement--motivation)
- [Core Objectives](#core-objectives)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Computer Vision & AI Methodology](#computer-vision--ai-methodology)
  - [Model Architecture & Specifications](#model-architecture--specifications)
  - [Verified Evaluation Metrics](#verified-evaluation-metrics)
- [Processing & Escalation Workflows](#processing--escalation-workflows)
  - [Video Ingestion & Detection Pipeline](#video-ingestion--detection-pipeline)
  - [Municipal Grievance Lifecycle & SLA Escalation](#municipal-grievance-lifecycle--sla-escalation)
- [Repository Structure](#repository-structure)
- [Installation & Setup](#installation--setup)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
- [Environment Configuration](#environment-configuration)
- [How to Run](#how-to-run)
  - [Dual-Server Development Setup](#dual-server-development-setup)
  - [Standalone Pipeline Execution (CLI)](#standalone-pipeline-execution-cli)
- [Dataset Engineering & Reconstruction](#dataset-engineering--reconstruction)
- [Limitations & Future Scope](#limitations--future-scope)
- [Author & Acknowledgments](#author--acknowledgments)

---

## Executive Overview

Unrepaired potholes lead to vehicular damage, severe traffic congestion, and fatal road accidents globally. Traditional municipal reporting relies heavily on manual, slow, citizen-driven complaints that lack verified spatial coordinates and photographic evidence. 

**RoadDefect OS** replaces reactive reporting with an automated, proactive civic intelligence pipeline:
1. **Automated Vision Pipeline**: High-accuracy pothole detection on vehicle dashcam video streams.
2. **Spatial Synchronization**: Frame-accurate GPS track matching (GPX/CSV) to pinpoint real-world coordinates.
3. **Multi-Object Tracking (ByteTrack)**: Persistent tracking across sequential video frames to synthesize distinct physical potholes.
4. **Spatial Deduplication**: Haversine clustering to group reports within configurable physical distance thresholds (preventing ticket spamming).
5. **Civic Escalation Engine**: Automated mapping to municipal monitoring sectors, dispatching official complaints with photo evidence and enforcing a strict 24-hour statutory response deadline.

---

## Problem Statement & Motivation

- **Road Hazard Crisis**: Deteriorating road surfaces pose significant safety hazards to commuters, commercial fleets, and emergency services.
- **Reporting Bottlenecks**: Citizens rarely report defects due to cumbersome municipal hotlines, resulting in hazards remaining unaddressed for weeks or months.
- **Complaint Duplication**: A single high-traffic pothole often generates dozens of redundant reports, overwhelming municipal administrative capacity.
- **Lack of Accountability**: Municipal field officers frequently lack automated tracking, SLAs, and immutable audit logs to verify inspection and repair status.

---

## Core Objectives

- Develop a lightweight, accurate deep-learning model calibrated for road surface defects.
- Implement robust multi-object tracking to distinguish between a pothole visible across 30 consecutive video frames and 30 separate potholes.
- Provide a responsive, high-performance web dashboard with real-time Leaflet GIS mapping, video inspection, and governance auditing.
- Automate statutory municipal escalation workflows with email dispatch and SLA breach tracking.
- Deliver dual-database architectural support: local zero-config SQLite for rapid field trials and PostgreSQL + PostGIS for enterprise deployment.

---

## Key Features

- **Uploaded Videos & Video Library**: Stream original dashcam footage, view processing progress, review live frame previews, stream browser-playable H.264 annotated outputs, and download processed media.
- **Interactive View Stats Console**: Clean 2-column menu layout displaying detection counts, unique pothole tallies, empirical average confidences by category (High, Medium, Low), video ingestion metadata, location binding, operator assignments, model parameters, and Phase 2 benchmark validation.
- **Interactive GIS Map Console**: Leaflet-based geospatial visualization featuring marker clusters, severity color-coding, sector boundaries, and location-detail inspector panels.
- **Municipal Grievance Lifecycle**: State machine transitions (`DRAFT` $\to$ `PENDING_REVIEW` $\to$ `APPROVED` $\to$ `SUBMITTED` $\to$ `ACKNOWLEDGED` $\to$ `RESOLVED` / `REJECTED`) with an immutable audit log recording every transition, actor, and timestamp.
- **Automated 24-Hour SLA Escalation**: Dedicated background worker monitoring pending acknowledgments; automatically promotes complaints from Level 1 (Junior Engineer) to Level 2 (Executive Engineer) upon deadline breach.
- **Sector & Operator Management**: Direct assignment of maintenance corridors to municipal jurisdictions, road names, and designated field officers.
- **Database Administration Console**: In-app schema inspection, connection status verification, and telemetry auditing.

---

## System Architecture

```mermaid
flowchart TD
    subgraph INGESTION["1. Video & Telemetry Ingestion"]
        A[Dashcam Video MP4] --> B[Frame Extractor - OpenCV]
        C[GPS Track GPX/CSV] --> D[GPS Synchronizer - Linear Interpolation]
        B & D --> E[Synchronized Frame + Lat/Lng Stream]
    end

    subgraph AI_PIPELINE["2. AI Perception & Tracking"]
        E --> F[YOLO26s Custom Pothole Detector]
        F --> G[ByteTrack Kalman + IoU Multi-Object Tracker]
        G --> H[Physical Track & Observation Synthesizer]
        H --> I[Spatial Deduplicator - Haversine Clustering]
    end

    subgraph STORAGE["3. Storage & Evidence Vault"]
        I --> J[(SQLAlchemy ORM - SQLite / PostGIS)]
        I --> K[Local Storage / AWS S3 Evidence Vault]
        B & F --> L[imageio-ffmpeg H.264 Browser Video Exporter]
    end

    subgraph GOVERNANCE["4. Civic Governance & Escalation"]
        J --> M[FastAPI REST API Layer]
        M --> N[Municipal Officer Dashboard - React 19]
        J --> O[24-Hour SLA Escalation Monitor]
        O -->|Breach Alert| P[Level 2 Senior Escalation Notification]
    end
```

---

## Technology Stack

| Layer | Technologies | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4 | Responsive civic dashboard, landing page, video inspection & GIS map |
| **Mapping & UI Icons** | Leaflet, React-Leaflet, Lucide React | Geospatial defect plotting, marker clustering, dark-purple UI system |
| **Backend API** | FastAPI, Starlette, Pydantic v2 | High-throughput asynchronous REST API services |
| **Database & ORM** | SQLAlchemy 2.0, Alembic, SQLite, PostgreSQL + PostGIS | Dual-mode persistence, spatial geometry indexing, migration management |
| **Deep Learning** | PyTorch 2.x, Ultralytics YOLO26s | Object detection for road surface hazards |
| **Computer Vision** | OpenCV (cv2), imageio-ffmpeg | Frame extraction, coordinate rendering, H.264 video encoding |
| **Object Tracking** | ByteTrack, Scipy, NumPy | Kalman filter tracking across video sequences |
| **Task Queue & Async** | Celery 5.x, Redis, Python threading | Background video processing, SLA timer polling |
| **Notifications** | Jinja2, SMTP, Mock Provider | Automated municipal grievance dispatch |

---

## Computer Vision & AI Methodology

### Model Architecture & Specifications

The detection backbone employs a custom **YOLO26s** architecture trained on validated, bounding-box clamped road surface hazard datasets. 

- **Weights Identifier**: `baseline_yolo26s_attempt2` (`best.pt`)
- **Checksum (SHA-256)**: `F636C46DA8CF44EF4D7AC0D9F763A2964DFD037240F0FDE8725CE5A5C2BF1D65`
- **Trained Epochs**: 100 epochs (Best checkpoint at epoch 88)
- **Input Resolution**: $640 \times 640$ px (canonical image size)
- **Operational Confidence Threshold**: $\ge 0.70$ (strict production filter; field UI allows $\ge 0.25$)
- **NMS IoU Threshold**: $0.60$

### Verified Evaluation Metrics

> *Metrics extracted directly from supervised validation ground-truth evaluation ([`weights/model_metadata.json`](weights/model_metadata.json)).*

#### Supervised Phase 2 Validation Set (66 images, 187 ground-truth potholes)
| Metric | Value | Technical Note |
| :--- | :---: | :--- |
| **mAP@50** | **81.23%** | Peak validation mean Average Precision at 0.50 IoU |
| **mAP@50–95** | **60.14%** | Strict multi-IoU threshold mean Average Precision |
| **Precision** | **92.57%** | True positives: 137, False positives: 11 |
| **Recall** | **73.26%** | Defect coverage rate at operating threshold |
| **F1 Score** | **81.79%** | Harmonic mean of precision and recall |

#### Holdout Test Set (67 images, 161 ground-truth potholes)
| Metric | Value | Technical Note |
| :--- | :---: | :--- |
| **Precision** | **95.19%** | True positives: 99, False positives: 5 |
| **Recall** | **61.49%** | Conservative high-confidence classification |
| **F1 Score** | **74.72%** | Test set harmonic mean |

---

## Processing & Escalation Workflows

### Video Ingestion & Detection Pipeline

```
[Upload Video] 
      │
      ▼
1. Metadata Inspection: Container, codec, frame count, resolution, FPS validation
      │
      ▼
2. Frame Extraction: Sampled at target frequency (default: 1.0 fps or custom interval)
      │
      ▼
3. GPS Telemetry Synchronization: Linear time-matched interpolation against GPX/CSV tracks
      │
      ▼
4. YOLO Perception: Deep learning inference generating candidate bounding boxes & confidences
      │
      ▼
5. ByteTrack Multi-Object Association: Assigns continuous Track IDs across temporal frames
      │
      ▼
6. Observation Synthesis: Aggregates track observations into single distinct physical defects
      │
      ▼
7. Spatial Deduplication: Haversine distance clustering groups co-located reports (radius: 15m)
      │
      ▼
8. Transactional Persistence & Export: Commits DB entities and renders browser-playable H.264 MP4
```

### Municipal Grievance Lifecycle & SLA Escalation

```
                  ┌───────────────┐
                  │     DRAFT     │
                  └───────┬───────┘
                          │ (Assign Location / Officer)
                          ▼
               ┌───────────────────────┐
               │    PENDING_REVIEW     │
               └───────┬───────────────┘
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
  ┌───────────────┐          ┌───────────────┐
  │   REJECTED    │          │   APPROVED    │
  └───────────────┘          └───────┬───────┘
                                     │ (Dispatch to Field Authority)
                                     ▼
                             ┌───────────────┐
                             │   SUBMITTED   │ ──► [24h SLA Countdown Started]
                             └───────┬───────┘
                                     │
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
             [Within 24h]                      [Exceeds 24h]
                    │                                 │
                    ▼                                 ▼
         ┌─────────────────────┐           ┌─────────────────────┐
         │    ACKNOWLEDGED     │           │      ESCALATED      │
         └──────────┬──────────┘           │  (Level 1 -> 2)     │
                    │                      └──────────┬──────────┘
                    ▼                                 │
         ┌─────────────────────┐                      ▼
         │      RESOLVED       │ ◄────────────────────┘
         └─────────────────────┘
```

---

## Repository Structure

```
.
├── frontend/                          # React 19 + TypeScript + Vite UI Console
│   ├── src/
│   │   ├── api/                       # Typed Axios API clients (videos, complaints, etc.)
│   │   ├── components/                # Modular UI components (Map, Modals, Video Library)
│   │   │   ├── video/                 # VideoUploader, ProcessModal, VideoStatsModal
│   │   │   ├── map/                   # PotholeMap, LocationDetailPanel, ObservationPanel
│   │   │   └── complaint/             # ApprovalModal, RejectionModal, SubmitModal
│   │   └── pages/                     # Overview, Videos, Map, Complaints, Escalations, Database
│   ├── package.json                   # Frontend dependencies & scripts
│   └── vite.config.ts                 # Vite bundler configuration & API proxy
├── src/                               # Backend Application & AI Modules
│   ├── api/                           # FastAPI application, routers, schemas, dependencies
│   │   ├── routers/                   # videos, jobs, observations, complaints, escalations, locations
│   │   └── schemas/                   # Pydantic v2 data transfer schemas
│   ├── database/                      # SQLAlchemy models, repository layer, session config
│   ├── deduplication/                 # Haversine spatial candidate clustering
│   ├── detection/                     # YOLO model adapter & configuration
│   ├── gps/                           # GPX and CSV telemetry parsers & frame synchronizer
│   ├── notifications/                 # Notification services (SMTP & Mock provider)
│   ├── pipeline/                      # Standalone video pipeline runners
│   ├── storage/                       # Local filesystem & AWS S3/MinIO storage adapters
│   ├── tracking/                      # ByteTrack Kalman filter tracker implementation
│   ├── video/                         # Frame extraction & video codec handling
│   └── workers/                       # Pipeline runner, Celery tasks, escalation worker
├── tests/                             # Comprehensive unit & integration test suite (100 tests)
├── weights/                           # Model weights directory (metadata tracked, .pt gitignored)
│   └── model_metadata.json            # Model SHA-256 checksum & benchmark audit report
├── scripts/                           # Standalone utility & pipeline CLI scripts
├── docs/                              # Architecture decision records & phase documentation
├── .env.example                       # Documented environment variable template
├── .gitignore                         # Comprehensive exclusion of models, secrets, videos, datasets
├── alembic.ini                        # Alembic database migration configuration
├── docker-compose.yml                 # PostGIS container orchestration
├── PHASE_STATUS.md                    # Detailed checkpoint progress tracker
├── requirements.txt                   # Production Python package dependencies
└── README.md                          # Project documentation
```

---

## Installation & Setup

### Prerequisites
- **Python**: Version `3.10` or higher (`3.11`, `3.12`, `3.13` supported)
- **Node.js**: Version `18.x` or higher (`npm` included)
- **Git**: Version `2.x`+
- **Hardware**: CPU supported; NVIDIA GPU recommended for accelerated YOLO inference

### Backend Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/KaushCodeVibes/AI-Pothholes-Detection-Reporting-Platform.git
   cd AI-Pothholes-Detection-Reporting-Platform
   ```

2. **Create and Activate a Virtual Environment**:
   ```bash
   # Linux / macOS:
   python3 -m venv .venv
   source .venv/bin/activate

   # Windows (PowerShell):
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment Variables**:
   ```bash
   cp .env.example .env
   # Edit .env to adjust database URL or storage paths if desired
   ```

### Frontend Setup

1. **Navigate to the Frontend Directory**:
   ```bash
   cd frontend
   ```

2. **Install Node Modules**:
   ```bash
   npm install
   ```

---

## Environment Configuration

Copy `.env.example` to `.env`. Key configuration options include:

```ini
# Environment Mode
ENVIRONMENT=development
LOG_LEVEL=INFO

# Database Connection (Default: Zero-config SQLite)
DATABASE_URL=sqlite:///./pothole_dev.db

# Production PostGIS Database (Optional)
# DATABASE_URL=postgresql+psycopg://pothole_user:password@localhost:5432/pothole_db

# Object Storage ("local" or "s3")
STORAGE_BACKEND=local
STORAGE_LOCAL_ROOT=data/storage

# Celery Task Queue (Set true to run asynchronously in FastAPI threads without Redis daemon)
CELERY_TASK_ALWAYS_EAGER=true

# YOLO Model Configuration
YOLO_WEIGHTS_PATH=weights/best.pt
YOLO_CONF_THRESHOLD=0.70
YOLO_IOU_THRESHOLD=0.60
YOLO_DEVICE=cpu
```

---

## How to Run

### Dual-Server Development Setup

#### Terminal 1 — FastAPI Backend Server:
```bash
python -m uvicorn src.api.main:app --host 0.0.0.0 --port 8000 --reload
```
- **Backend API Root**: `http://localhost:8000`
- **Swagger Documentation**: `http://localhost:8000/docs`
- **ReDoc Documentation**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

#### Terminal 2 — Vite React Frontend:
```bash
cd frontend
npm run dev
```
- **Web Console UI**: `http://localhost:3000`

---

### Standalone Pipeline Execution (CLI)

You can execute end-to-end processing without launching the browser:

- **Run Video Extraction & GPS Synchronization**:
  ```bash
  python scripts/run_video_pipeline.py --video Dataset/Videos/cityRoad_potHoles.mp4 --fps 1.0
  ```

- **Run Object Tracking & Spatial Deduplication**:
  ```bash
  python scripts/run_tracking_pipeline.py --video-id cityRoad_potHoles --demo-mock --deduplicate
  ```

- **Run the 24-Hour Municipal SLA Escalation Check**:
  ```bash
  python -c "from src.workers.escalation_worker import run_escalation_check; print(run_escalation_check())"
  ```

- **Run Full Automated Test Suite**:
  ```bash
  python -m unittest discover tests/ "test_*.py"
  ```

---

## Dataset Engineering & Reconstruction

To maintain repository efficiency and prevent Git LFS bandwidth limits, raw image binaries and model weights are intentionally excluded via `.gitignore`. 

- **Original Annotated Dataset**: 665 Pascal VOC XML annotations and 1,739 verified bounding boxes across train, val, and test splits.
- **Deterministic Dataset Reconstruction**:
  If you have the image binary archive, populate the splits deterministically using the manifest:
  ```bash
  python scripts/reconstruct_dataset.py --source /path/to/raw/images
  ```
- **Model Checkpoints**: Download or place your trained `best.pt` file inside the `weights/` directory.

---

## Limitations & Future Scope

### Current Limitations
- **Hardware Extrinsics**: GPS coordinates represent vehicle dashcam location rather than physical depth-projected road coordinates.
- **Lighting Extremes**: Severe night-time or low-contrast wet pavement conditions can reduce detection recall.
- **Weather Sensitivity**: Heavy rain obscuring the windshield can trigger false positives from road water puddles.

### Future Scope
- **Stereo Vision & Monocular Depth Estimation**: Integrating depth maps (e.g., MiDaS or Depth-Anything) to calculate physical pothole volume and crater depth.
- **Edge Deployment**: Compiling models to TensorRT and ONNX for real-time onboard processing on NVIDIA Jetson or Raspberry Pi units.
- **Mobile Fleet Telematics**: Native Android / iOS applications for field survey drivers with automated telemetry streaming.

---

## Author & Acknowledgments

- **Platform Architect & Maintainer**: [KaushCodeVibes](https://github.com/KaushCodeVibes)
- **Framework Acknowledgments**:
  - [Ultralytics](https://github.com/ultralytics/ultralytics) for the YOLO perception framework
  - [FastAPI](https://fastapi.tiangolo.com/) for modern Python asynchronous APIs
  - [Leaflet](https://leafletjs.com/) for open-source geospatial visualization
  - [ByteTrack](https://github.com/ifzhang/ByteTrack) for simple, high-performance multi-object tracking
