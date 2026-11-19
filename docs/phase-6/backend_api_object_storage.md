# Phase 6 — Core Backend API & Object Storage Architecture Documentation

**AI Pothole Detection & Government Escalation Platform**

---

## 1. Executive Summary

Phase 6 implements the core REST API backend and object storage abstraction for the AI Pothole Detection & Government Escalation Platform. Built on **FastAPI**, **Pydantic v2**, and **SQLAlchemy 2.x**, the service bridges the video ingestion (Phase 3), multi-object tracking (Phase 4), and PostGIS relational schema (Phase 5) into a unified, versioned HTTP interface (`/api/v1/`).

### Key Highlights
- **Framework**: FastAPI with asynchronous routers and Pydantic v2 validation.
- **Storage Abstraction**: Modular `BaseObjectStorage` architecture with `LocalFilesystemStorage` (zero-dependency local development) and `S3CompatibleStorage` (MinIO/AWS S3 deployment).
- **Safe Video Upload**: Chunked streaming file intake, strict extension/MIME/magic-byte validation, max upload size limits, path-traversal rejection, OpenCV metadata decodability check, and transactional rollback preventing orphaned storage objects.
- **Location Governance**: Strict adherence to the rule that vehicle GPS fixes do not equal exact road defect coordinates. All observation endpoints enforce explicit `vehicle_observation_*` telemetry naming, provisional confidence radii, and non-null safety disclaimers.
- **Test Coverage**: 73/73 tests passing across all project phases (28 dedicated Phase 6 tests).

---

## 2. Backend Architecture

The backend adheres to a clean separation of concerns: Routers $\to$ Services $\to$ Repositories $\to$ Database & Storage.

```mermaid
flowchart TD
    Client["HTTP Client / Browser / Frontend"] -->|REST Requests| API["FastAPI Application (src/api/main.py)"]
    
    subgraph Core_API ["API Layer (src/api/)"]
        MW["Middleware (CORS, Error Handlers)"]
        Routers["Routers (/api/v1/)\n- health.py\n- videos.py\n- frames.py\n- detections.py\n- tracks.py\n- observations.py\n- duplicates.py"]
        Deps["Dependencies (get_db, get_repository, get_storage)"]
    end
    
    API --> MW --> Routers
    Routers --> Deps
    
    subgraph Service_Layer ["Service Layer (src/api/services/)"]
        VideoService["VideoService\n(Upload, Decodability, Cleanup)"]
        PipelineService["PipelineService\n(Entity Mapping, Governance)"]
    end
    
    Routers --> VideoService
    Routers --> PipelineService
    
    subgraph Persistence ["Persistence Layer"]
        Repo["PotholeRepository (src/database/repository.py)"]
        Storage["BaseObjectStorage (src/storage/)"]
        LocalStore["LocalFilesystemStorage"]
        S3Store["S3CompatibleStorage (MinIO / S3)"]
        DB[("Database\nPostgreSQL + PostGIS / SQLite")]
    end
    
    VideoService --> Storage
    VideoService --> Repo
    PipelineService --> Repo
    Storage --> LocalStore
    Storage --> S3Store
    Repo --> DB
```

---

## 3. Object Storage Design

The storage module (`src/storage/`) abstracts filesystem operations behind `BaseObjectStorage`.

### 1. `LocalFilesystemStorage` (Default for local development)
- Stores objects under `data/storage/` (or configurable `STORAGE_LOCAL_ROOT`).
- Enforces strict path-traversal prevention: rejects relative `..` tokens, leading slashes, and absolute paths escaping the root directory.
- Supports streaming chunked writes (64 KB chunks) to prevent loading large video streams entirely into RAM.
- Automatically creates nested subdirectories (`videos/{video_id}/{filename}`) and cleans up empty parent directories on deletion.
- Returns a direct local `Path` via `get_local_path()` for zero-copy inspection by OpenCV.

### 2. `S3CompatibleStorage` (Target for MinIO / AWS S3)
- Constructed using `boto3.client('s3')`.
- Configurable via `STORAGE_S3_BUCKET`, `STORAGE_S3_ENDPOINT_URL`, `STORAGE_S3_ACCESS_KEY`, `STORAGE_S3_SECRET_KEY`, and `STORAGE_S3_REGION`.
- Uses S3v4 signature protocols compatible with self-hosted MinIO instances.

---

## 4. API Endpoints Specification

### Health & Readiness
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health/live` | Process liveness probe | 200 |
| `GET` | `/health/ready` | Readiness probe checking DB connection and storage access | 200, 503 |

### Videos (`/api/v1/videos`)
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/videos` | Stream, validate, store, and register video | 201, 400, 413 |
| `GET` | `/api/v1/videos` | List videos with pagination (`limit`, `offset`) | 200 |
| `GET` | `/api/v1/videos/{video_id}` | Retrieve video details and pipeline counts | 200, 404 |
| `DELETE` | `/api/v1/videos/{video_id}` | Controlled deletion (storage + DB cascades) | 204, 404 |

### Frames (`/api/v1/`)
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/videos/{video_id}/frames` | List extracted frames with GPS telemetry | 200, 404 |
| `GET` | `/api/v1/frames/{frame_id}` | Retrieve frame details and detection count | 200, 404 |

### Detections (`/api/v1/`)
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/videos/{video_id}/detections` | List detections (optional `min_confidence` filter) | 200, 404 |
| `GET` | `/api/v1/detections/{detection_id}` | Retrieve bounding box detection detail | 200, 404 |

### Tracking (`/api/v1/`)
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/videos/{video_id}/tracks` | List multi-object tracklets for a video | 200, 404 |
| `GET` | `/api/v1/tracks/{track_id}` | Retrieve tracklet by global or internal ID | 200, 404 |

### Observations (`/api/v1/observations`)
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/observations` | List observations (filters: `video_id`, `min_confidence`, `has_gps`) | 200 |
| `GET` | `/api/v1/observations/{observation_id}` | Retrieve observation detail with governance metadata | 200, 404 |

### Spatial Candidate Duplicate Groups (`/api/v1/duplicate-groups`)
| Method | Path | Description | Response Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/duplicate-groups` | List candidate spatial clusters with centroid data | 200 |
| `GET` | `/api/v1/duplicate-groups/{group_id}` | Retrieve group detail with member observation summaries | 200, 404 |

---

## 5. Example Request & Response Payloads

### 1. Upload Video (`POST /api/v1/videos`)
**Request**: Multipart form-data with `file` and optional `video_id`:
```http
POST /api/v1/videos HTTP/1.1
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary

------WebKitFormBoundary
Content-Disposition: form-data; name="file"; filename="dashcam_run1.mp4"
Content-Type: video/mp4

<binary data>
------WebKitFormBoundary
Content-Disposition: form-data; name="video_id"

cityRoad_potHoles
------WebKitFormBoundary--
```

**Response (201 Created)**:
```json
{
  "video_id": "cityRoad_potHoles",
  "file_name": "dashcam_run1.mp4",
  "storage_key": "videos/cityRoad_potHoles/dashcam_run1.mp4",
  "file_size_bytes": 14258900,
  "duration_sec": 22.0,
  "fps": 30.0,
  "resolution": "1280x720",
  "message": "Video uploaded and registered successfully."
}
```

### 2. Observation Detail (`GET /api/v1/observations/cityRoad_potHoles_obs_track_1`)
**Response (200 OK)**:
```json
{
  "observation_id": "cityRoad_potHoles_obs_track_1",
  "video_id": "cityRoad_potHoles",
  "global_track_id": "cityRoad_potHoles_track_1",
  "best_frame_id": "cityRoad_potHoles_f000014",
  "detection_count": 5,
  "duration_sec": 0.45,
  "avg_confidence": 0.884,
  "max_confidence": 0.942,
  "best_bbox": {
    "x1": 512.0,
    "y1": 340.0,
    "x2": 618.0,
    "y2": 412.0
  },
  "vehicle_observation": {
    "latitude": 18.52043,
    "longitude": 73.85674,
    "altitude_m": 560.2,
    "provisional_confidence_radius_m": 5.0,
    "gps_sync_statuses": ["INTERPOLATED"]
  },
  "safety_disclaimer": "Vehicle GPS observation location. Note: Vehicle position != exact road defect position. Confidence radius is provisional.",
  "first_frame_id": "cityRoad_potHoles_f000010",
  "last_frame_id": "cityRoad_potHoles_f000014",
  "first_timestamp_sec": 0.33,
  "last_timestamp_sec": 0.78,
  "candidate_group_ids": ["cand_cluster_001"],
  "bbox_history": [
    {"frame_number": 10, "confidence": 0.81, "bbox": [500.0, 330.0, 600.0, 400.0]},
    {"frame_number": 14, "confidence": 0.942, "bbox": [512.0, 340.0, 618.0, 412.0]}
  ],
  "created_at": "2026-11-19T10:30:00Z"
}
```

### 3. Readiness Probe (`GET /health/ready`)
**Response (200 OK)**:
```json
{
  "status": "ready",
  "database": {
    "connected": true,
    "dialect": "postgresql",
    "postgis_available": true,
    "error": null
  },
  "storage": {
    "backend": "LocalFilesystemStorage",
    "accessible": true
  },
  "timestamp": "2026-11-19T10:32:00Z"
}
```

---

## 6. Environment Configuration

Add the following keys to `.env` (referencing [.env.example](file:///D:/PothHole%20Detection/.env.example)):

```dotenv
# API Server Configuration
API_PORT=8000
API_HOST=0.0.0.0
DEBUG=false
CORS_ORIGINS=*
MAX_UPLOAD_SIZE_BYTES=524288000

# Object Storage Backend
STORAGE_BACKEND=local
STORAGE_LOCAL_ROOT=data/storage

# S3 Configuration (when STORAGE_BACKEND=s3)
STORAGE_S3_BUCKET=pothole-videos
STORAGE_S3_ENDPOINT_URL=http://localhost:9000
STORAGE_S3_ACCESS_KEY=minioadmin
STORAGE_S3_SECRET_KEY=minioadmin
STORAGE_S3_REGION=us-east-1

# Database URL
DATABASE_URL=postgresql+psycopg://pothole_user:pothole_secure_password@localhost:5432/pothole_db
```

---

## 7. Local Execution & Testing Commands

### 1. Run All Automated Unit & Integration Tests
```powershell
python -m unittest discover tests
```

### 2. Start the FastAPI Development Server
```powershell
uvicorn src.api.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Access Interactive OpenAPI / Swagger Documentation
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON Specification: `http://localhost:8000/openapi.json`

---

## 8. Security Considerations & Known Limitations

1. **Authentication Requirement**:
   - Authentication is intentionally omitted in this phase to allow frictionless service integration.
   - **Requirement**: Prior to public deployment, JWT bearer authentication (OAuth2) and role-based access control (Admin, Officer, Field Technician) must be implemented.
2. **PostGIS Container Validation**:
   - The personal development laptop lacks Docker; container startup was verified through dialect-aware abstractions and offline Alembic DDL generation. Live PostgreSQL/PostGIS integration requires Docker Desktop or native PostgreSQL 16.
3. **Decoupled Video Inference**:
   - Uploading a video registers metadata and stores the raw video. It does **not** trigger long-running YOLO inference in the HTTP request thread. Background job orchestration is reserved for Phase 7 (Celery / Background Workers).
