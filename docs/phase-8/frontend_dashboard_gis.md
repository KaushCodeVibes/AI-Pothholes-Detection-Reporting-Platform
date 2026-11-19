# Phase 8 — Frontend Dashboard & GIS Visualization Documentation

## 1. Executive Summary

Phase 8 implements an enterprise-grade, government-compliant GIS dashboard for the **AI Pothole Detection & Government Escalation Platform**. Built with React 19, Vite, TypeScript, and Tailwind CSS (v4), the dashboard provides municipal authorities, road inspection engineers, and system operators with real-time visualization of survey video passes, automated pothole detections, geospatial candidate duplicate clusters, and statutory grievance escalation workflows under the Pune Municipal Corporation (PMC).

The entire application was developed on the local laptop environment, consuming the versioned REST API (`/api/v1/`) exposed by the FastAPI backend (Phase 6) and Celery background worker (Phase 7).

---

## 2. Technology Stack & Design System

| Layer / Concern | Technology | Selection Rationale |
|---|---|---|
| **Build Tool & Bundler** | Vite 8.3 + TypeScript 5.8 | Ultra-fast HMR, strict type safety, optimized production code-splitting. |
| **Frontend Framework** | React 19 + React Router v7 | Component-driven architecture, modular declarative routing. |
| **Styling & Design System** | Tailwind CSS v4 (`@tailwindcss/vite`) | Modern CSS utility framework, clean government SaaS theme with dark navy `#0f172a` chrome. |
| **GIS & Mapping** | Leaflet 1.9 + React-Leaflet 5.0 | Interactive web GIS, custom SVG DivIcon markers, confidence radius circles, tile layer support. |
| **Analytics & Data Viz** | Recharts 2.15 | Responsive SVG charts (BarChart for job stages, PieChart for complaint distribution). |
| **Icons & Indicators** | Lucide React | High-contrast, semantic SVG iconography. |
| **HTTP Client** | Axios 1.7 | Centralized error interceptor, upload progress tracking, base URL configuration. |

---

## 3. Architecture & Directory Structure

The frontend application is organized under `frontend/src/` with a modular separation of concerns:

```text
frontend/
├── dist/                              # Compiled production assets
├── src/
│   ├── api/                           # API service layer and TypeScript interfaces
│   │   ├── client.ts                  # Axios instance with baseURL and error interceptors
│   │   ├── types.ts                   # Pydantic-aligned schema types and convenient aliases
│   │   ├── videos.ts                  # Video upload, listing, metadata, and processing triggers
│   │   ├── jobs.ts                    # Background worker job querying and status telemetry
│   │   ├── observations.ts            # Pothole observation filtering and grievance drafting
│   │   ├── complaints.ts              # Complaint review, approval, rejection, submission, and audit logs
│   │   ├── escalations.ts             # Escalation event ledger and manual 24-hour SLA triggers
│   │   └── dashboard.ts               # Aggregated overview metrics and distribution data
│   ├── components/
│   │   ├── common/                    # Design system components
│   │   │   ├── Badge.tsx              # StatusBadge and SeverityBadge with accessible colors
│   │   │   ├── Button.tsx             # Standard buttons (primary, outline, danger, ghost) with loading states
│   │   │   ├── Card.tsx               # Content cards and KpiCard with trend metrics
│   │   │   ├── Modal.tsx              # Accessible backdrop modal dialogs
│   │   │   ├── Table.tsx              # Responsive enterprise data tables with pagination
│   │   │   ├── LoadingState.tsx       # Loading spinners and status indicators
│   │   │   ├── EmptyState.tsx         # Empty state placeholders with call-to-action
│   │   │   └── DevelopmentNotice.tsx  # Prototype environment and strict location governance banners
│   │   ├── layout/                    # Layout shell components
│   │   │   ├── Sidebar.tsx            # Dark navy navigation sidebar with 8 core sections
│   │   │   ├── Header.tsx             # Sticky header with title, refresh triggers, and jurisdiction pill
│   │   │   └── MainLayout.tsx         # Shell integrating sidebar, notices, and dynamic router outlet
│   │   ├── map/                       # GIS mapping components
│   │   │   ├── PotholeMap.tsx         # Leaflet container, DivIcon markers, radius circles, filters
│   │   │   └── ObservationPanel.tsx   # Flyout drawer displaying observation details & draft actions
│   │   ├── video/                     # Dashcam video workflow components
│   │   │   ├── VideoUploader.tsx      # Drag-and-drop file upload with format check and progress bar
│   │   │   └── ProcessModal.tsx       # Processing configuration with custom vs. mock model toggle
│   │   └── complaint/                 # Human-in-the-loop governance components
│   │       ├── ApprovalModal.tsx      # Officer assignment and PMC hierarchy selection (DEC-12)
│   │       ├── RejectionModal.tsx     # Rejection dialog with mandatory justification
│   │       ├── SubmitModal.tsx        # Official dispatch confirmation with 24-hour SLA explanation
│   │       └── AuditHistoryModal.tsx  # Chronological state transition audit trail
│   ├── pages/                         # Core view components (8 sections)
│   │   ├── OverviewPage.tsx           # Executive KPIs, Recharts charts, recent jobs and complaints
│   │   ├── MapPage.tsx                # Interactive GIS defect map with slide-over drawer
│   │   ├── VideosPage.tsx             # Video library, upload modal, processing modal, deletion
│   │   ├── JobsPage.tsx               # Background extraction/inference jobs, 5s live polling
│   │   ├── ObservationsPage.tsx       # Observation records, telemetry filters, grievance drafting
│   │   ├── ComplaintsPage.tsx         # Grievance dossiers, status/ward filters, review gate actions
│   │   ├── EscalationsPage.tsx        # 24h SLA hierarchy stepper, manual check trigger, audit log
│   │   └── SettingsPage.tsx           # Backend diagnostics, latency, model status, governance policies
│   ├── App.tsx                        # Router configuration and layout wrapper
│   ├── index.css                      # Tailwind v4 import and Leaflet CSS
│   └── main.tsx                       # React application entry point
├── package.json                       # Dependencies and build scripts
├── tsconfig.json                      # TypeScript root configuration
├── tsconfig.app.json                  # Application TypeScript settings with @ path alias
└── vite.config.ts                     # Vite build configuration with @tailwindcss/vite
```

---

## 4. Eight Core Application Sections

### 1. Overview (`/`)
- **Executive KPIs**: Total survey videos, completed processing runs, total pothole observations, georeferenced observations, and active escalations.
- **Visual Analytics (Recharts)**:
  - *Background Job Pipeline Distribution*: Bar chart detailing jobs in `QUEUED`, `PROCESSING`, `COMPLETED`, `WAITING_FOR_MODEL`, and `FAILED` states.
  - *Municipal Grievance Breakdown*: Donut pie chart representing distribution across `DRAFT`, `APPROVED`, `SUBMITTED`, `ACKNOWLEDGED`, and `RESOLVED` stages.
- **Operational Feeds**: Real-time listing of the most recent pipeline runs and citizen defect grievance dossiers.

### 2. Pothole Map (`/map`)
- **Interactive GIS Map**: Rendered with OpenStreetMap tiles centered on Pune Municipal Corporation coordinates (`18.5204° N, 73.8567° E`).
- **Dynamic Markers**: Custom SVG DivIcon markers color-coded by detection confidence:
  - Red: High Confidence ($\ge 85\%$)
  - Orange: Medium Confidence ($65\% - 84\%$)
  - Yellow: Low Confidence ($< 65\%$)
- **Spatial Uncertainty Circles**: Leaflet `Circle` overlays depicting the provisional GPS confidence radius ($\pm 15.0$m default) around the vehicle fix.
- **Interactive Filter Bar**: Filter by source video and adjust the minimum confidence threshold slider in real time.
- **Inspection Flyout Drawer**: Selecting any marker slides open `ObservationPanel` detailing observation ID, track ID, confidence, vehicle coordinates, uncertainty radius, and an instant **"Draft Municipal Grievance"** button.

### 3. Video Management (`/videos`)
- **Video Library**: Paginated table listing filename, duration, frame rate, resolution, file size, and upload timestamp.
- **Streaming Uploader**: Drag-and-drop file upload modal with real-time percentage progress bar, client-side format validation (`.mp4`, `.avi`, `.mov`), and a 500 MB file size limit.
- **Pipeline Processing Trigger**: Modal allowing operators to launch extraction and detection pipelines with configurable sampling intervals (default: 0.5s / 2 FPS).
- **Model Selection Toggle**: Allows toggling between the custom YOLO26s checkpoint and the deterministic Mock/Heuristic model, with an informative notice regarding `WAITING_FOR_MODEL`.

### 4. Processing Jobs (`/jobs`)
- **Asynchronous Pipeline Telemetry**: Table tracking background extraction, tracking, and spatial deduplication jobs.
- **Progress Tracking**: Granular progress bars reflecting stages from `METADATA_INSPECTION` to `PERSISTENCE`.
- **Live Polling**: Configurable 5-second automatic background polling toggle.
- **Model Checkpoint Banner**: Prominent explanation of `WAITING_FOR_MODEL` state, clarifying that custom YOLO26s weights are training on the college workstation (Phase 2).
- **Inspection Modal**: Detailed telemetry modal displaying error logs, stage durations, and parameters.

### 5. Observations (`/observations`)
- **Comprehensive Record Ledger**: Filterable table of all detected pothole tracks.
- **Multi-Parameter Filtering**: Filter by source video, confidence threshold slider, and GPS availability (`All`, `With GPS`, `Missing / Unsynchronized`).
- **Telemetry Inspection**: Modal displaying bounding box coordinates `[x1, y1, x2, y2]`, frame number, track duration, and vehicle GPS fix.
- **Grievance Drafting**: One-click action to create a new complaint dossier pre-populated with observation telemetry.

### 6. Complaints & Governance Review Gate (`/complaints`)
- **Municipal Dossier Ledger**: Listing complaint reference, title, severity, status, ward, assigned officer, and submission timestamp.
- **Human Review Gate (DEC-12)**:
  - *Approve Action*: Opens `ApprovalModal` requiring reviewer identity, Pune Municipal Corporation (PMC) ward selection (`Shivajinagar`, `Kothrud`, `Aundh-Baner`, etc.), and designated Junior Engineer assignment.
  - *Reject Action*: Opens `RejectionModal` enforcing a mandatory justification (minimum 5 characters).
  - *Submit Action*: Opens `SubmitModal` confirming official dispatch and explaining the statutory 24-hour SLA timer.
  - *Acknowledge Action*: Simulates municipal officer receipt to pause escalation.
  - *Audit History*: Opens `AuditHistoryModal` displaying a chronological timeline of every state transition, actor, and timestamp.

### 7. Escalations (`/escalations`)
- **Statutory 24-Hour Hierarchy Stepper**: Visual representation of the three-tier escalation ladder:
  - *Tier 1 (0–24 Hours)*: Junior Ward Engineer (Field inspection & work order initiation).
  - *Tier 2 (24–48 Hours)*: Assistant Municipal Commissioner / Ward Officer (Administrative review).
  - *Tier 3 (>48 Hours)*: Additional Municipal Commissioner / Road Dept Head (Central audit logging).
- **Manual SLA Trigger**: Operator action button (`POST /api/v1/escalations/check`) to evaluate active submitted complaints, scan for overdue dossiers, and generate escalation events.
- **Escalation Ledger**: Audit table recording escalation ID, complaint reference, triggered tier, escalation justification, and mock notification dispatch telemetry.

### 8. System Settings & Diagnostics (`/settings`)
- **Backend API Gateway Probe**: Live ping to `/api/v1/health` reporting connection latency, uptime, and framework version.
- **YOLO26s Model Engine Status**: Reports model lifecycle status (`TRAINING_IN_PROGRESS_ON_COLLEGE_WORKSTATION`), active pipeline adapter (`MockDetectionAdapter`), and target checkpoint path (`yolo26s_pothole_best.pt`).
- **Municipal Governance Settings**: Summarizes authority jurisdiction (PMC), primary ward zone, statutory SLA window (24 hours), and safe notification dispatch mode.
- **Location Governance Policy Summary**: Explains DEC-09 (vehicle GPS labeling) and DEC-12 (mandatory human approval gate).

---

## 5. Strict Location Governance & Data Integrity

In accordance with architectural decisions **ADR-004**, **ADR-005**, **ADR-006**, and **ADR-009**:

1. **Unconditional Labeling**: Coordinates displayed across the map, popups, tables, observation panels, and complaints are explicitly labeled as **"Vehicle GPS Observation Location"**. They are never mislabeled as verified ground-truth defect coordinates.
2. **Confidence Radius Overlays**: Every georeferenced observation renders a visual uncertainty circle (default: $\pm 15.0$m) to convey consumer GNSS receiver drift and camera mounting offset.
3. **Graceful Handling of Missing GPS**: Observations without synchronized GPS are clearly labeled with an amber indicator: *"GPS Missing / Unsynchronized (Vehicle Sensor Estimate Unavailable)"*. The system strictly forbids fabricating coordinates or snapping arbitrary points to a map.
4. **Mandatory Banners**: Every major page incorporates an un-dismissible location governance notice stating:
   > *"Vehicle GPS Observation Location: Coordinates represent the survey vehicle position at the time of frame capture, not verified ground truth defect coordinates. Ground verification by the municipal ward engineer is mandatory prior to work order issuance."*

---

## 6. Human Review Gate Workflow

Under **DEC-12**, autonomous submission of complaints is strictly prevented:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: AI Detection & Grievance Drafted
    DRAFT --> REJECTED: Operator Rejects (Mandatory Justification)
    DRAFT --> APPROVED: Operator Approves (Assigns Officer & Ward)
    APPROVED --> SUBMITTED: Operator Confirms Official Dispatch
    SUBMITTED --> ACKNOWLEDGED: Municipal Officer Acknowledges
    SUBMITTED --> ESCALATED: 24h SLA Exceeded Without Ack (Tier 2/3)
    ESCALATED --> ACKNOWLEDGED: Senior Officer Acknowledges
    ACKNOWLEDGED --> RESOLVED: Repair Completed & Closed
```

1. **DRAFT Status**: Newly initiated complaints remain in `DRAFT`. The backend and frontend prevent submission directly from `DRAFT` (returning `409 Conflict`).
2. **Review & Approval**: The operator reviews the video evidence, bounding box, confidence score, and vehicle GPS fix. In `ApprovalModal`, the operator inputs their identity and selects the responsible ward engineer.
3. **Official Submission**: In `SubmitModal`, the operator is presented with a clear disclaimer:
   - *"Submission will officially transmit this grievance to municipal authorities and start the statutory 24-hour SLA timer."*
   - *"In development mode, notification dispatches (email/SMS) are safely simulated to prevent unsolicited live communications."*
4. **24-Hour SLA Timer**: Upon submission, `escalation_deadline_utc` is set to `submitted_at + 24 hours`. If unacknowledged after 24 hours, the escalation engine advances the dossier to Tier 2.

---

## 7. Controlled Model Weights Handling

Because the custom YOLO26s model is undergoing training on the college workstation (Phase 2), Phase 8 enforces clean, transparent handling of model states:

1. **`WAITING_FOR_MODEL` Display**:
   - If a background job is submitted with `use_mock=False` and weights are absent, the job is held at 50% progress in `WAITING_FOR_MODEL` status.
   - The UI displays an amber badge with an informative tooltip explaining: *"Awaiting Phase 2 custom-trained weights (`yolo26s_pothole_best.pt`)."*
2. **Pipeline Verification via Mock Adapter**:
   - The `ProcessModal` includes a dedicated toggle: *"Use Mock / Heuristic Detector (Safe Pipeline Test)"*.
   - Selecting this mode allows operators to verify the complete end-to-end flow (video extraction, ByteTrack tracking, GPS interpolation, observation clustering, and grievance drafting) without waiting for GPU training completion.

---

## 8. Verification & Test Suite Reconciliation

### Phase 7 Test Suite Inventory Reconciliation
During Phase 8 kickoff, the test inventory was audited to reconcile an earlier markdown reporting discrepancy (85 actual tests vs. 93 in the report table). An automated test discovery script confirmed that exactly **85 tests** exist across 17 test modules:

| Test File | Test Class | Passing Tests |
|---|---|---|
| `tests/test_object_storage.py` | `TestObjectStorage` | 10 |
| `tests/test_api_entities.py` | `TestAPIEntities` | 8 |
| `tests/test_complaints_and_escalations.py` | `TestComplaintsAndEscalations` | 8 |
| `tests/test_api_videos.py` | `TestAPIVideos` | 7 |
| `tests/test_gps_synchronizer.py` | `TestGPSSynchronizer` | 7 |
| `tests/test_gps_parser.py` | `TestGPSParsers` | 6 |
| `tests/test_byte_tracker.py` | `TestByteTracker` | 5 |
| `tests/test_detection_adapter.py` | `TestDetectionAdapter` | 5 |
| `tests/test_spatial_deduplication.py` | `TestSpatialDeduplication` | 5 |
| `tests/test_background_jobs.py` | `TestBackgroundJobs` | 4 |
| `tests/test_database_models.py` | `TestDatabaseModels` | 4 |
| `tests/test_frame_extractor.py` | `TestFrameExtractor` | 4 |
| `tests/test_api_health.py` | `TestAPIHealth` | 3 |
| `tests/test_database_repository.py` | `TestDatabaseRepository` | 3 |
| `tests/test_data_importer.py` | `TestDataImporter` | 2 |
| `tests/test_observation_generator.py` | `TestObservationGenerator` | 2 |
| `tests/test_video_pipeline.py` | `TestVideoPipeline` | 2 |
| **Total** | **17 Test Modules** | **85 Passing Tests** |

The documentation in `docs/phase-7/background_worker_escalation_engine.md` was updated with the verified breakdown.

### Frontend Compilation & Verification
```bash
npm run build --prefix frontend
```
- **Result**: `✓ built in 1.00s`
- **Output Artifacts**:
  - `dist/index.html` (0.45 kB)
  - `dist/assets/index-j_wMZ83b.css` (52.66 kB)
  - `dist/assets/index-CY85rK6C.js` (1,039.88 kB)
- **TypeScript Verification**: `tsc -b` completed with **0 errors**.

### Backend Test Suite Verification
```bash
python -m unittest discover tests
```
- **Result**: `Ran 85 tests in 4.833s. OK`
- **Regressions**: **0 regressions**; full backward compatibility preserved.

---

## 9. Local Deployment Instructions

### Starting the Backend API
```powershell
# In project root D:\PothHole Detection
python src/api/main.py
# Backend will listen on http://localhost:8000
# OpenAPI documentation available at http://localhost:8000/docs
```

### Starting the Frontend Development Server
```powershell
cd frontend
npm run dev
# Vite development server will listen on http://localhost:5173
# API requests to /api are proxied to http://localhost:8000
```
