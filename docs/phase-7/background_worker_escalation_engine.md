# Phase 7 — Background Worker & Government Escalation Engine

**AI Pothole Detection & Government Escalation Platform**  
**Environment**: Personal Laptop (Python 3.13, Windows)  
**Status**: COMPLETED ✅  
**Test Suite**: 85/85 Passing across all phases  

---

## 1. Executive Summary

Phase 7 establishes the asynchronous compute and governance backbone of the AI Pothole Detection & Government Escalation Platform. It delivers two decoupled, production-grade subsystems:

1. **Background Video Processing Engine**:
   - Asynchronous execution using **Celery 5.7+** and **Redis**.
   - Zero-dependency local developer execution via configurable eager execution mode (`CELERY_TASK_ALWAYS_EAGER=true`).
   - Granular 6-stage video processing pipeline: Frame Extraction (Phase 3) $\to$ GPS Synchronization (Phase 3) $\to$ YOLO Object Detection (Phase 4) $\to$ ByteTrack Tracking (Phase 4) $\to$ Spatial Candidate Deduplication (Phase 4) $\to$ Relational & PostGIS Persistence (Phase 5).
   - **Controlled Model Weights Policy**: If custom-trained YOLO26s weights (`best.pt`) are absent and `use_mock=False`, the job gracefully halts at stage 4 (50% progress) in a distinct `WAITING_FOR_MODEL` state. The system never downloads unverified third-party models or fabricates detections.

2. **Government Complaint Lifecycle & 24-Hour Escalation Engine**:
   - Strict administrative state machine governing citizen defect reports: `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `SUBMITTED`, `ACKNOWLEDGED`, `ESCALATION_PENDING`, `ESCALATED`, `RESOLVED`, `REJECTED`.
   - **Mandatory Human Approval**: Direct submission of `DRAFT` complaints to municipal authorities is strictly blocked (HTTP 409 Conflict). Official dispatch requires human review and authorization (`POST /approve`).
   - **Strict 24-Hour Acknowledgement SLA**: The 24-hour escalation clock starts strictly upon confirmed `SUBMITTED` status (`escalation_deadline_utc = submitted_at + 24 hours`). Neither message delivery nor email open tracking constitutes acknowledgement; only explicit confirmation (`POST /acknowledge`) halts escalation.
   - **Administrative Hierarchy Safety Boundary**: If the 24-hour SLA expires without acknowledgement:
     - If a verified senior officer exists in the administrative hierarchy, status transitions to `ESCALATED`, the escalation level increments, and the senior officer is notified.
     - If the administrative hierarchy is unverified, status transitions to `ESCALATION_PENDING` with `requires_manual_escalation=True`. The system **NEVER** invents fake officer names, emails, or escalation chains.
   - **Idempotent Notification Subsystem**: Decoupled `NotificationService` supporting `MockNotificationProvider` and `SMTPNotificationProvider`. Disabled by default in development (`NOTIFICATION_ENABLED=false`) with mandatory safety disclaimers and idempotency guarantees.

---

## 2. Architecture & Subsystems

```
                                      +------------------------------------+
                                      |          FastAPI REST API          |
                                      +------------------------------------+
                                        | POST /videos/{id}/process          | POST /complaints/{id}/submit
                                        v                                    v
                             +--------------------+               +--------------------+
                             | Celery Task Queue  |               |  Grievance Engine  |
                             | (Redis or Eager)   |               +--------------------+
                             +--------------------+                          |
                                        |                                    | 24h SLA Check
                                        v                                    v
+------------------------------------------------------------------+  +--------------------+
|                      Video Pipeline Runner                       |  |  Escalation Worker |
|  1. Metadata Inspection (5%)                                     |  +--------------------+
|  2. Frame Extraction (20%)       --> VideoFrameExtractor (Ph 3)  |             |
|  3. GPS Synchronization (35%)    --> GPSSynchronizer (Ph 3)      |             v
|  4. Object Detection (50%)       --> Custom YOLO / WAITING_MODEL |  +--------------------+
|  5. ByteTrack Tracking (70%)     --> ByteTracker (Ph 4)          |  |  Notification Svc  |
|  6. Spatial Deduplication (85%)  --> SpatialDeduplicator (Ph 4)  |  |  (Mock / SMTP)     |
|  7. Relational Persistence (95%) --> PotholeRepository (Ph 5)    |  +--------------------+
|  8. Done (100%)                  --> VideoProcessingJob COMPLETED|             |
+------------------------------------------------------------------+             v
                                        |                             +--------------------+
                                        v                             |  Audit & Log Trail |
                             +--------------------+                   +--------------------+
                             | PostgreSQL/PostGIS |
                             +--------------------+
```

---

## 3. Video Processing Job Lifecycle

### State Machine

```
      +-----------+
      |  QUEUED   | <--- POST /api/v1/videos/{video_id}/process
      +-----------+
            |
            v
      +-----------+
      |PROCESSING | (Stages 1-3: Metadata, Frames, GPS)
      +-----------+
            |
            +---------------------------------+
            | (YOLO Weights Missing &         | (YOLO Weights Present OR
            |  use_mock=False)                |  use_mock=True)
            v                                 v
   +-------------------+              +---------------+
   | WAITING_FOR_MODEL |              |  PROCESSING   | (Stages 4-7: Tracking,
   +-------------------+              +---------------+  Deduplication, DB)
                                              |
                             +----------------+----------------+
                             |                                 |
                             v                                 v
                       +-----------+                     +-----------+
                       | COMPLETED |                     |  FAILED   |
                       +-----------+                     +-----------+
```

### Granular Processing Stages

| Stage Enum | Progress % | Subsystem Used | Description |
|---|---|---|---|
| `METADATA_INSPECTION` | 5% | OpenCV / Storage | Verify video existence in storage, inspect container format, duration, FPS, and frame count. |
| `FRAME_EXTRACTION` | 20% | `VideoFrameExtractor` (Phase 3) | Sample video frames at configurable interval (e.g. 1.0s) and store frames in processed directory. |
| `GPS_SYNCHRONIZATION` | 35% | `GPSSynchronizer` (Phase 3) | Interpolate GPS track coordinates with extracted frame timestamps. If GPS track missing, mark `NO_GPS_DATA`. |
| `YOLO_INFERENCE` | 50% | `YOLODetectionAdapter` / `MockDetector` | Execute custom-trained YOLO26s detection. If weights missing and `use_mock=False`, transition to `WAITING_FOR_MODEL`. |
| `BYTE_TRACKING` | 70% | `VideoTrackerPipeline` / `ByteTracker` (Phase 4) | Multi-object tracking across frames; synthesize track-level observations with detection histories. |
| `SPATIAL_DEDUPLICATION` | 85% | `SpatialDeduplicator` (Phase 4) | Proximity clustering ($\le 20.0$m) to group candidate duplicate observations across recording passes. |
| `PERSISTENCE` | 95% | `PotholeRepository` (Phase 5) | Relational database transaction inserting frames, GPS fixes, detections, tracks, observations, and candidate groups. |
| `DONE` | 100% | Pipeline Orchestrator | Record total processing duration and mark job as `COMPLETED`. |

---

## 4. Government Complaint Lifecycle & Escalation Engine

### Complaint State Machine

```
   POST /observations/{id}/complaints
               |
               v
          +---------+
          |  DRAFT  |
          +---------+
            |     |
 (Approve)  |     |  (Reject with documented reason)
            v     v
     +----------+   +----------+
     | APPROVED |   | REJECTED |
     +----------+   +----------+
            |
            | POST /complaints/{id}/submit
            v
     +-----------+ <--- 24-Hour SLA Timer Starts Strictly Here
     | SUBMITTED |
     +-----------+
       |       |
       |       | (24h Unacknowledged)
       |       +---------------------------------------------+
       |                                                     |
       | POST /acknowledge                                  v
       v                                              (Verified Senior Officer?)
+--------------+                                      /                        \
| ACKNOWLEDGED |                                [Yes]/                          \[No]
+--------------+                                    v                            v
                                            +-----------+             +--------------------+
                                            | ESCALATED |             | ESCALATION_PENDING |
                                            +-----------+             | (manual flag = True)
                                                  |                   +--------------------+
                                                  v
                                      (Escalate Level + 1)
```

### Safety Rules & Administrative Governance

1. **Human Approval Gate**:
   - Official grievances dispatched to government authorities cannot be created autonomously.
   - An administrator must review the observation, photographic evidence, and proposed jurisdiction before calling `POST /api/v1/complaints/{id}/approve`.
   - Calling `/submit` on a complaint in `DRAFT` status returns `HTTP 409 Conflict`.

2. **Strict 24-Hour SLA Definition**:
   - The countdown begins strictly at `submitted_at` UTC timestamp:
     $$\text{escalation\_deadline\_utc} = \text{submitted\_at} + 24\text{ hours}$$
   - Email delivery receipts or simulated opens are explicitly disregarded as acknowledgement.
   - Only calling `POST /api/v1/complaints/{id}/acknowledge` (with `acknowledged_by` and source) sets `acknowledged_at` and transitions the complaint to `ACKNOWLEDGED`, permanently halting automated escalation.

3. **Hierarchy Verification & Manual Escalation Boundary**:
   - When a complaint is overdue ($\text{escalation\_deadline\_utc} \le \text{now()}$) and unacknowledged:
     - **Verified Hierarchy Case**: If `jurisdiction` is mapped to a verified administrative roster (e.g. `PUNE_MUNICIPAL_CORP`), the complaint escalates to the next officer in the seniority hierarchy (Level 1 $\to$ Level 2 $\to$ Level 3). An escalation event is recorded, an audit entry logged, and an escalation alert dispatched.
     - **Unverified Hierarchy Case**: If `jurisdiction` is unverified or senior officer is undefined:
       - Status transitions to `ESCALATION_PENDING`.
       - `requires_manual_escalation` is flagged as `True`.
       - An escalation event with status `MANUAL_INTERVENTION_REQUIRED` is logged.
       - **Strict Governance**: The system **NEVER** fabricates placeholder officer names, fake email addresses, or arbitrary escalation chains.

4. **Location Governance in Grievances**:
   - All complaint records preserve the distinction between vehicle GPS coordinates and ground-truth defect coordinates.
   - The non-null safety disclaimer is permanently attached to each complaint:
     > *"Vehicle GPS observation location. Note: Vehicle position != exact road defect position. Confidence radius is provisional."*

---

## 5. Notification Subsystem

### Provider Architecture

- **`BaseNotificationProvider`**: Abstract interface defining `send_notification(...)` returning typed `NotificationDeliveryResult`.
- **`MockNotificationProvider`**: Default provider for testing and offline development. Generates deterministic mock notification IDs (`mock_...`) without network calls.
- **`SMTPNotificationProvider`**: Production provider for SMTP dispatch. Strictly disabled by default (`NOTIFICATION_ENABLED=false`).
- **`NotificationService`**: High-level orchestrator handling rendering, idempotency enforcement, database logging (`NotificationLog`), and error recovery.

### Safety Disclaimers in Dispatch Templates

Every notification email includes explicit statutory disclaimers:
- Vehicle GPS observation coordinates with provisional accuracy bounds.
- Explicit notification that vehicle coordinates reflect dashcam vehicle location, not survey-grade defect centroids.
- Clear link for official acknowledgement (`POST /api/v1/complaints/{id}/acknowledge`).

---

## 6. Database Schema & Alembic Migration

Migration file: `alembic/versions/002_phase7_worker_and_escalation.py`  
Revises: `001_initial_schema`  

### Tables Created

1. **`video_processing_jobs`**:
   - `id`, `job_id` (UUID), `video_id` (FK $\to$ `videos.id`), `job_status` (Enum), `processing_stage` (Enum), `progress_percentage` (Float), `retry_count`, `max_retries`, `idempotency_key` (Unique), `last_error_code`, `safe_error_message`, `duration_sec`, `parameters_json`, `created_at`, `started_at`, `completed_at`.
2. **`complaints`**:
   - `id`, `complaint_id` (UUID), `observation_id` (FK $\to$ `observations.id`), `status` (Enum), `severity` (Enum), `title`, `description`, `evidence_urls_json`, `vehicle_observation_latitude`, `vehicle_observation_longitude`, `provisional_confidence_radius_m`, `safety_disclaimer`, `jurisdiction`, `assigned_officer_id`, `assigned_officer_name`, `assigned_officer_email`, `approval_status`, `approved_by`, `approved_at`, `submitted_at`, `acknowledged_at`, `acknowledged_by`, `acknowledgement_source`, `resolution_at`, `escalation_deadline_utc`, `current_escalation_level`, `requires_manual_escalation`, `created_at`, `updated_at`.
3. **`complaint_audit_logs`**:
   - `id`, `complaint_id` (FK $\to$ `complaints.id`), `action`, `from_status`, `to_status`, `actor`, `details`, `created_at`.
4. **`notification_logs`**:
   - `id`, `notification_id` (UUID), `complaint_id` (FK $\to$ `complaints.id`), `notification_type`, `recipient_email`, `recipient_name`, `subject`, `provider`, `status`, `error_message`, `idempotency_key` (Unique), `sent_at`, `created_at`.
5. **`escalation_events`**:
   - `id`, `event_id` (UUID), `complaint_id` (FK $\to$ `complaints.id`), `escalation_level`, `deadline_utc`, `triggered_at`, `previous_officer_id`, `escalated_to_officer_id`, `escalation_status`, `notes`.

---

## 7. API Endpoints

### Video Processing Jobs

- `POST /api/v1/videos/{video_id}/process`: Queue background processing job with configurable sampling interval and mock settings.
- `GET /api/v1/jobs`: List video processing jobs with pagination and status filtering.
- `GET /api/v1/jobs/{job_id}`: Retrieve detailed job execution state, stage, progress, and duration.

### Complaints & Grievances

- `POST /api/v1/observations/{observation_id}/complaints`: Create human-reviewed complaint draft linked to defect observation.
- `GET /api/v1/complaints`: List complaints with pagination, status, and severity filters.
- `GET /api/v1/complaints/{complaint_id}`: Retrieve full complaint details, assigned officer, and escalation deadline.
- `POST /api/v1/complaints/{complaint_id}/approve`: Administrative review approval (`DRAFT` $\to$ `APPROVED`).
- `POST /api/v1/complaints/{complaint_id}/reject`: Administrative review rejection with documented reason (`DRAFT` $\to$ `REJECTED`).
- `POST /api/v1/complaints/{complaint_id}/submit`: Officially dispatch complaint to municipal officer; starts 24-hour SLA countdown.
- `POST /api/v1/complaints/{complaint_id}/acknowledge`: Record official officer acknowledgement; permanently stops escalation timer.
- `GET /api/v1/complaints/{complaint_id}/history`: Retrieve full chronological audit trail of complaint transitions.

### Escalation Management

- `GET /api/v1/escalations`: List 24-hour escalation trigger events.
- `GET /api/v1/escalations/{event_id}`: Retrieve details of specific escalation event.
- `POST /api/v1/escalations/check`: Manually trigger evaluation of overdue complaints (invoked by scheduler/cron).

---

## 8. Verification & Test Suite

The automated test suite covers the complete background worker, pipeline runner, complaint state machine, and escalation rules:

1. **`tests/test_background_jobs.py`** (4 tests):
   - `test_job_waiting_for_model_when_weights_absent`: Verifies controlled `WAITING_FOR_MODEL` state when `best.pt` is missing and `use_mock=False`.
   - `test_job_successful_mock_execution`: Verifies end-to-end pipeline execution (frames, tracking, deduplication, DB persistence) with `use_mock=True`.
   - `test_prevent_duplicate_concurrent_jobs`: Verifies HTTP 409 Conflict when queuing duplicate job on active video.
   - `test_list_and_get_jobs`: Verifies job listing, filtering, and detail endpoints.

2. **`tests/test_complaints_and_escalations.py`** (8 tests):
   - `test_complaint_creation_and_location_governance`: Verifies draft creation, location governance, and initial audit trail.
   - `test_complaint_approval_workflow`: Verifies human approval and officer assignment.
   - `test_complaint_rejection_workflow`: Verifies documented rejection and subsequent transition blocks.
   - `test_cannot_submit_unapproved_draft`: Verifies strict human approval policy (unapproved draft cannot be submitted).
   - `test_official_submission_and_24h_sla_timer`: Verifies 24-hour SLA deadline calculation and initial notification logging.
   - `test_explicit_acknowledgement_stops_escalation`: Verifies officer acknowledgement halts automated escalation.
   - `test_24h_escalation_with_verified_hierarchy`: Verifies escalation to Level 2 senior officer when SLA is breached.
   - `test_24h_escalation_unverified_hierarchy_manual_flag`: Verifies `requires_manual_escalation=True` without inventing fake officers.

### Full Test Suite Run

```
Ran 85 tests in 4.864s
OK
```

---

## 9. Developer Execution Instructions

### A. Zero-Dependency Mode (Default / Laptop Development)
No external Redis or Celery daemons required. Set in `.env`:
```env
CELERY_TASK_ALWAYS_EAGER=true
NOTIFICATION_ENABLED=false
```
Execute tests:
```bash
python -m unittest discover tests
```

### B. Standard Celery Worker Mode (Production / Staging)
With Redis running locally on `localhost:6379`:
```bash
# Terminal 1: Start FastAPI server
uvicorn src.api.main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2: Start Celery Worker
celery -A src.workers.celery_app.celery_app worker --loglevel=info -P solo

# Terminal 3: Start Celery Beat (Escalation Scheduler)
celery -A src.workers.celery_app.celery_app beat --loglevel=info
```
