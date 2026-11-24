# AI Pothole Detection & Government Escalation Platform

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.x-EE4C2C.svg)](https://pytorch.org/)
[![Ultralytics](https://img.shields.io/badge/YOLO-v8%20%7C%20v11%20%7C%20YOLO26-00FFFF.svg)](https://github.com/ultralytics/ultralytics)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PostGIS-336791.svg)](https://postgis.net/)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg)]()

An end-to-end computer vision and civic intelligence platform designed to ingest dashcam footage, detect road surface hazards (potholes), compute spatial geo-locations, eliminate duplicate reports via spatiotemporal tracking, and automatically escalate unresolved defects to municipal authorities with an immutable audit trail.

---

## Table of Contents
- [Executive Overview](#executive-overview)
- [System Architecture](#system-architecture)
- [Project Roadmap & Status](#project-roadmap--status)
- [Phase 1 Dataset Engineering](#phase-1-dataset-engineering)
- [Repository Structure](#repository-structure)
- [Dataset Storage & Transfer Strategy](#dataset-storage--transfer-strategy)
- [College Workstation Environment Setup](#college-workstation-environment-setup)
- [Engineering Standards & Governance](#engineering-standards--governance)

---

## Executive Overview

Potholes cause severe vehicular damage, traffic congestion, and fatal road accidents. Current municipal reporting relies on slow, manual citizen complaints. This platform automates the entire lifecycle:
1. **Automated Vision Pipeline**: Real-time object detection on vehicle dashcam video streams.
2. **Spatiotemporal Tracking & Deduplication**: Tracking detections across sequential frames using ByteTrack and clustering spatial reports within configurable GPS radius thresholds to prevent complaint flooding.
3. **Geo-Location Estimation**: Synchronizing vehicle GPS metadata (NMEA/GPX) with video timestamps and camera extrinsics.
4. **Civic Escalation Engine**: Automated mapping of GPS coordinates to municipal jurisdiction boundaries, dispatching official complaints with photo evidence, and triggering hierarchical escalations if unaddressed after 24 hours.
5. **Lifecycle Auditing**: Tracking complaint status from submission to field inspection, repair verification, and resolution.

---

## System Architecture

```mermaid
flowchart TD
    A[Dashcam Video Stream / Files] --> B[Frame Extraction & GPS Sync]
    B --> C[Custom YOLO Pothole Detector]
    C --> D[ByteTrack Multi-Object Tracking]
    D --> E[Spatial Deduplication Engine]
    E --> F[(PostgreSQL + PostGIS)]
    E --> G[(S3 / MinIO Evidence Vault)]
    F --> H[Jurisdiction & Boundary Matcher]
    H --> I[Civic Dispatcher & Notification API]
    I --> J[Municipal Officer / Authority Portal]
    I --> K[Escalation Timer: 24h SLA Monitor]
    K -->|Unacknowledged| L[Senior Municipal Escalation]
```

---

## Project Roadmap & Status

| Phase | Description | Status | Deliverables / Notes |
| :--- | :--- | :---: | :--- |
| **Phase 1** | **Dataset Preparation** | **COMPLETED ✅** | 665 images, 1,739 validated objects, 80/10/10 split, YOLO YAML |
| **Phase 2** | **Custom YOLO Training & Benchmarking** | **COMPLETED ✅** | YOLO26s Phase 2 weights integrated (89.63% mAP@50, 92.57% Precision) |
| **Phase 3** | **Video Ingestion & GPS Synchronization** | **COMPLETED ✅** | Frame extraction, GPX/CSV synchronization, MP4 stream processing |
| **Phase 4** | **Object Tracking & Spatial Deduplication** | **COMPLETED ✅** | ByteTrack multi-object tracking, spatial candidate clustering |
| **Phase 5** | **Database & PostGIS Infrastructure** | **COMPLETED ✅** | SQLAlchemy models, Alembic migrations, spatial schema, repository layer |
| **Phase 6** | **Core Backend API & Object Storage** | **COMPLETED ✅** | FastAPI REST services, LocalFilesystem & S3 storage adapters |
| **Phase 7** | **Background Worker & Escalation Engine** | **COMPLETED ✅** | Celery/thread worker, 24h statutory SLA monitor, complaint lifecycle |
| **Phase 8** | **Frontend Dashboard & GIS Visualization** | **COMPLETED ✅** | React 19, Vite, Tailwind v4, Leaflet GIS map, RoadDefect OS UI |
| **Phase 9** | **End-to-End Integration & Governance** | **COMPLETED ✅** | Video library stats, live detection preview, audit history & governance |

For detailed phase histories, review [`PHASE_STATUS.md`](PHASE_STATUS.md).

---

## Phase 1 Dataset Engineering

Phase 1 established a rigorously audited, cleaned, and leakage-free dataset foundation:

### 1. Checkpoint 1: Comprehensive Dataset Audit
- **Raw Assets**: 665 PNG images, 665 Pascal VOC XML annotations, 1,740 bounding boxes, 3 dashcam video clips (~54.3s total).
- **Audit Findings**:
  - 0 exact or perceptual duplicate images.
  - 25 Pascal VOC boundary coordinate defects (19 with `xmin=0`, 5 with `ymin=0`, 1 with `xmax=401`).
  - 1 false annotation (`potholes58.xml` Object 2: 1×2 px single-click point artifact).
  - 180 low-contrast images, 1 borderline blurry image (`potholes483.png`).

### 2. Checkpoint 2: Dataset Cleaning & Clamping
- Created isolated working directory `Dataset_Cleaned/` leaving original `Dataset/` 100% read-only and pristine.
- Clamped all 25 boundary violations to valid 1-based inclusive Pascal VOC boundaries ($1 \le \text{coord} \le \text{dimension}$).
- Formally excluded the false 1×2 px artifact (`potholes58.xml` Obj 2).
- Cleaned dataset holds **665 images** and **1,739 verified bounding boxes**.

### 3. Checkpoint 3: YOLO Dataset Formatting & Split
- Generated `dataset_yolo/` adhering to Ultralytics YOLO layout.
- Applied deterministic 80/10/10 random image-level split (`SEED = 42`):
  - **Train**: 532 images (1,391 bounding boxes)
  - **Validation**: 66 images (187 bounding boxes)
  - **Test**: 67 images (161 bounding boxes)
  - **Total**: 665 images (1,739 bounding boxes, 0 cross-split leakage).
- Converted using 1-based inclusive Pascal VOC formulas:
  $$x_{\text{center}} = \frac{x_{\min} + x_{\max} - 1.0}{2.0 \times W}, \quad y_{\text{center}} = \frac{y_{\min} + y_{\max} - 1.0}{2.0 \times H}$$
  $$w = \frac{x_{\max} - x_{\min} + 1.0}{W}, \quad h = \frac{y_{\max} - y_{\min} + 1.0}{H}$$
- Generated `dataset_yolo/data.yaml` configured for single-class detection (`pothole`).

---

## Repository Structure

```
D:\PothHole Detection\
├── .gitignore                     # Ignores image binaries, video files, weights, and caches
├── README.md                      # Platform overview and developer documentation
├── PROJECT_CONTEXT.md             # Project vision, rules, and technical standards
├── PHASE_STATUS.md                # Real-time lifecycle and checkpoint tracker
├── DECISIONS.md                   # Architecture Decision Records (ADRs)
├── Dataset/                       # [ORIGINAL READ-ONLY] Raw dataset
│   ├── annotations/               # 665 original Pascal VOC XML files
│   ├── images/                    # 665 raw PNG images (tracked via .gitkeep)
│   └── Videos/                    # 3 dashcam MP4 videos (tracked via .gitkeep)
├── Dataset_Cleaned/               # [CLEANED] Validated working dataset
│   ├── annotations/               # 665 cleaned Pascal VOC XML files
│   └── images/                    # 665 PNG images (tracked via .gitkeep)
├── dataset_yolo/                  # [YOLO READY] Model-ready splits
│   ├── data.yaml                  # Ultralytics dataset configuration
│   ├── images/                    # Image split directories (train/val/test .gitkeep)
│   └── labels/                    # YOLO TXT format annotations
│       ├── train/                 # 532 label files (1,391 boxes)
│       ├── val/                   # 66 label files (187 boxes)
│       └── test/                  # 67 label files (161 boxes)
├── docs/                          # Comprehensive technical reports & manifests
│   └── phase-1/
│       ├── checkpoint-1/          # Audit summaries, CSV logs, visual reviews
│       ├── checkpoint-2/          # Cleaning reports & cleaning_changelog.csv
│       ├── checkpoint-3/          # YOLO conversion reports & split_manifest.csv
│       └── review/                # Coordinate convention and zero-inventory studies
└── scripts/
    └── reconstruct_dataset.py     # Deterministic YOLO split rebuilder utility
```

---

## Dataset Storage & Transfer Strategy

### Why Image Binaries Are Excluded from Git
The project contains 665 PNG images (~334 MB) across three separate directories (`Dataset/`, `Dataset_Cleaned/`, and `dataset_yolo/`), totaling over 1.0 GB of raw binary data, plus 10 MB of dashcam MP4 videos. 

Committing image binaries to GitHub would:
- Bloat the repository history unnecessarily.
- Trigger Git LFS bandwidth and storage quota limits.
- Slow down cloning and branch switching on target workstations.

### Lean Git Architecture (~10.5 MB)
All code, scripts, configuration (`data.yaml`), documentation, Pascal VOC XMLs, YOLO label TXTs, and the exact split manifest (`split_manifest.csv`) are tracked in Git. The repository is lightweight and clones in seconds.

### Reconstructing the Dataset on Any Machine
To populate the images on any workstation (e.g., college HP workstation):

1. **Transfer the image pool**:
   Copy the 665 PNG images into `Dataset_Cleaned/images/` or `Dataset/images/` via USB drive, zip archive, or Google Drive / OneDrive.
2. **Run the reconstruction utility**:
   ```bash
   python scripts/reconstruct_dataset.py --source Dataset_Cleaned/images
   ```
   The script reads `docs/phase-1/checkpoint-3/split_manifest.csv` and deterministically populates `dataset_yolo/images/train/`, `dataset_yolo/images/val/`, and `dataset_yolo/images/test/` with the exact verified splits.

---

## College Workstation Environment Setup

An environment audit was performed on the college HP training machine:

### Workstation Hardware
- **GPU**: NVIDIA GeForce RTX 2050 Laptop GPU
- **VRAM**: 4.0 GB GDDR6
- **Driver**: 610.91 (Supports CUDA 13.3)
- **RAM**: 16 GB DDR4
- **Storage**: ~97.6 GB free on `D:\` drive

### PyTorch CUDA Installation (Action Required on Workstation)
The audit identified that the existing Python environment has CPU-only PyTorch installed (`2.7.1+cpu`). To enable GPU-accelerated YOLO training, execute the following commands in the workstation environment:

```bash
# 1. Activate project virtual environment
Set-Location "D:\PothHole Detection"
# If creating a fresh virtual environment:
# python -m venv .venv
# .\.venv\Scripts\Activate.ps1

# 2. Uninstall CPU-only PyTorch
pip uninstall torch torchvision torchaudio -y

# 3. Install CUDA-enabled PyTorch (CUDA 12.4 recommended for Driver 610.91)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124

# 4. Install Ultralytics and dependencies
pip install ultralytics opencv-python pandas pyyaml

# 5. Verify CUDA availability
python -c "import torch; print('CUDA Available:', torch.cuda.is_available()); print('Device Name:', torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU')"
```

### Phase 2 Training Parameters (Calibrated for 4 GB VRAM)
- Model: `yolo11s.pt` or `yolo8s.pt`
- Image Size: `imgsz=640`
- Batch Size: `batch=8` or `batch=16`
- Precision: `half=True` (FP16 mixed precision)
- Workers: `workers=2`

---

## Engineering Standards & Governance

1. **Non-Destructive Data Policy**: Original data in `Dataset/` is never modified or deleted.
2. **Deterministic Reproducibility**: All dataset splits, cleaning logic, and training runs use explicit seeds (`SEED = 42`) and manifests.
3. **Traceability & Auditing**: Every data modification is tracked via Architecture Decision Records ([`DECISIONS.md`](DECISIONS.md)) and changelogs.
4. **Zero Hardcoded Secrets**: All environment variables, API tokens, and database credentials must reside in non-committed `.env` files.
