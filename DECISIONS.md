# Architecture & Engineering Decisions (ADR)

## ADR-001: Phase 1 Checkpoint 1 Audit Strategy
- **Status**: Approved & Executed
- **Context**: The raw dataset contains 665 images, 665 Pascal VOC annotations, and 3 dashcam videos. Annotations, format, and quality were unverified.
- **Decision**: Perform a non-destructive, read-only audit across all images, annotations, and videos before touching any model or data pipeline.
- **Consequences**: No original dataset files modified. Baseline audit reports created in `docs/phase-1/`.

## ADR-002: Dataset Cleaning & Boundary Clamping Policy (DEC-01 to DEC-06)
- **Status**: Approved & Executed
- **Context**: Audit revealed 25 boundary violations (19 with xmin=0, 5 with ymin=0, 1 with xmax=401), 1 false single-click point artifact (potholes58 obj 2), 180 low-contrast images, and 1 borderline blurry image (potholes483).
- **Decision**:
  1. Standardize to 1-based inclusive Pascal VOC coordinate policy ($1 \le \text{coord} \le \text{dimension}$).
  2. Clamp xmin/ymin from $0 \to 1$ and xmax from $401 \to 400$.
  3. Exclude `potholes58.xml` Object 2 (1x2 px false click artifact).
  4. Retain all other 1,739 bounding boxes and all 665 images.
  5. Perform all operations in an isolated directory `Dataset_Cleaned/`, leaving `Dataset/` untouched.
- **Consequences**: Cleaned dataset validated with exactly 665 images, 665 XMLs, 1,739 bounding boxes, and zero boundary violations.

## ADR-003: YOLO Format Conversion & Split Strategy (DEC-07)
- **Status**: Approved & Executed
- **Context**: Ultralytics YOLO requires normalized center coordinates $[0.0, 1.0]$ in text files partitioned into train/val/test splits.
- **Decision**:
  1. Map 1-based inclusive Pascal VOC coordinates using:
     - $x_{\text{center}} = (x_{\min} + x_{\max} - 1.0) / (2.0 \times W)$
     - $y_{\text{center}} = (y_{\min} + y_{\max} - 1.0) / (2.0 \times H)$
     - $w = (x_{\max} - x_{\min} + 1.0) / W$
     - $h = (y_{\max} - y_{\min} + 1.0) / H$
  2. Apply an 80/10/10 random image-level split with fixed random seed `SEED = 42`:
     - Train: 532 images (1,391 objects)
     - Val: 66 images (187 objects)
     - Test: 67 images (161 objects)
  3. Generate Ultralytics-compatible directory structure `dataset_yolo/` with `data.yaml`.
- **Consequences**: Deterministic, reproducible dataset prepared with zero data leakage risk (verified 0 duplicates and 0 sequential frame overlap). Ready for Phase 2 training.

## ADR-004: Video Frame Extraction & GPS Synchronization Architecture
- **Status**: Approved & Executed (Phase 3)
- **Context**: Raw dashcam video files (`Dataset/Videos/`) require frame extraction for object detection and tracking. Future deployments will stream GPS tracks, but real hardware source has not been finalized.
- **Decision**:
  1. Decouple video extraction from YOLO inference; store extracted frames under `data/processed/frames/` with deterministic IDs (`{video_id}_f{frame_number:06d}`).
  2. Use standard OpenCV sequential reading with configurable step/interval to guarantee zero timestamp drift without compression seek artifacts.
  3. Build modular, zero-dependency GPS parsers (`GPXGPSParser` and `CSVGPSParser`) using standard library `xml.etree.ElementTree` and `csv`.
  4. Implement linear coordinate and circular heading interpolation with a strict max gap threshold (default 5.0s); label dropouts as `UNRELIABLE_DELTA` and out-of-bounds as `TIME_OUT_OF_BOUNDS`.
  5. Enforce safety policy: Never generate fake coordinates; never treat vehicle GPS coordinate as defect coordinate; attach explicit confidence radius ($r_{\text{conf}}$) and disclaimer.
- **Consequences**: Modular ingestion engine ready for both offline test datasets and future live camera/GPS integrations. Baseline 56 frames extracted from 3 videos; test suite with 19 tests verified.

## ADR-005: Within-Video ByteTrack & Geospatial Candidate Deduplication Architecture
- **Status**: Approved & Executed (Phase 4)
- **Context**: Video frame sequences contain multiple detections of the same pothole across time, and different video runs may capture the same physical defect. An architecture is required to link frame detections into observations and cluster candidate duplicates without misrepresenting vehicle GPS as exact defect locations.
- **Decision**:
  1. Define a strict `BaseDetector` interface with `YOLODetectionAdapter` (ready for custom YOLO26s weights) and `MockDetector` (for deterministic simulation).
  2. Implement ByteTrack using pure Python and SciPy Hungarian assignment (`linear_sum_assignment`), avoiding C++ compiler requirements (`lap`) on Windows.
  3. Reset tracker state per video and isolate track IDs globally as `{video_id}_track_{track_id}`.
  4. Aggregate frame detections into persistent `TrackObservation` records containing detection histories, best frames, and representative vehicle GPS fixes.
  5. Apply Haversine proximity clustering ($\le 20.0$m default) to generate non-destructive `CandidateDuplicateGroup` entities, while isolating unmatchable observations (`INSUFFICIENT_GPS`).
  6. Enforce governance rule: Vehicle GPS coordinate $\ne$ pothole coordinate. All spatial matches are documented as provisional observation candidate clusters.
- **Consequences**: Multi-object tracking and cross-pass deduplication operating cleanly on CPU. 36 unit/integration tests verified. Ready for downstream PostGIS database persistence (Phase 5).

## ADR-006: Database & PostGIS Persistence Architecture
- **Status**: Approved & Executed (Phase 5)
- **Context**: Video frames, GPS traces, detections, tracks, observations, and spatial candidate duplicate groups generated by Phase 3 and Phase 4 require structured, persistent storage in a spatial relational database. The schema must support geospatial indexing, defect lifecycle management, and strict data governance (e.g. distinguishing vehicle GPS from pothole coordinate). Local developer environments may lack Docker or native PostGIS daemons while deployment environments utilize PostgreSQL 16 + PostGIS 3.4.
- **Decision**:
  1. Adopt PostgreSQL 16 + PostGIS 3.4 as the primary database engine with SQLAlchemy 2.x ORM and Alembic for version-controlled migrations.
  2. Implement a dialect-aware spatial type abstraction (`SpatialPoint`) that compiles to PostGIS `Geometry('POINT', 4326)` on PostgreSQL while seamlessly falling back to `VARCHAR(64)` on SQLite, enabling zero-friction, isolated unit tests without requiring native C SpatiaLite binaries.
  3. Design 8 normalized tables: `videos`, `frames`, `frame_gps`, `detections`, `tracks`, `observations`, `candidate_duplicate_groups`, and `candidate_duplicate_group_members`.
  4. Enforce strict location governance: Location columns are named `vehicle_observation_latitude`, `vehicle_observation_longitude`, and `vehicle_observation_geom`. Every observation enforces a non-null legal/safety disclaimer (`Vehicle GPS receiver position at time of observation, not verified ground truth coordinate`) and provisional confidence radius (`provisional_confidence_radius_m`).
  5. Provide a reproducible `docker-compose.yml` defining the `postgis/postgis:16-3.4` service with persistent volumes and healthchecks, alongside `.env.example` with zero hardcoded credentials.
  6. Implement an idempotent importer (`PotholeDataImporter`) and CLI (`scripts/import_processed_data.py`) supporting upserts, foreign key validation, and transactional rollbacks across repeated pipeline runs.
- **Consequences**: Standardized relational and spatial schema in place. 45/45 project tests passing. 100% of Phase 3 & 4 processed artifacts imported idempotently with zero data loss or duplicate creation. Ready for Phase 6 (Core Backend API).

## ADR-007: Core Backend API & Object Storage Architecture
- **Status**: Approved & Executed (Phase 6)
- **Context**: A unified, versioned HTTP API is required to connect video ingestion, frame extraction, multi-object tracking, defect observations, and spatial deduplication with the relational database and object storage. The system must support local zero-dependency development on laptops while seamlessly scaling to cloud object storage (MinIO/S3). Video uploads must be streaming-safe and robust against malicious files, memory exhaustion, or orphaned storage objects on database failure.
- **Decision**:
  1. Adopt FastAPI with asynchronous routers and Pydantic v2 schemas. Expose all core resources under `/api/v1/` and health probes at `/health/live` and `/health/ready`.
  2. Implement a modular storage abstraction (`BaseObjectStorage`) with `LocalFilesystemStorage` (default, path traversal-safe, zero Docker dependencies) and `S3CompatibleStorage` (MinIO/AWS S3 compatible).
  3. Enforce safe video upload lifecycle: chunked streaming file reads (preventing RAM exhaustion), magic byte container verification, max upload size limits, OpenCV decodability validation, and automatic storage cleanup on database write failure.
  4. Enforce strict location governance: distinguish vehicle observation locations from exact road defect coordinates in API responses by naming fields `vehicle_observation_*` and including non-null safety disclaimers and provisional confidence radii.
  5. Decouple video upload from model inference: HTTP video upload registers video metadata and object storage keys; it does not trigger blocking model inference or background video processing in the HTTP request thread.
- **Consequences**: Standardized, production-grade REST API in place. 73/73 tests passing. Clean separation of concerns ready for Phase 7 (Background Worker & Escalation Engine).

## ADR-008: Background Video Worker, Government Complaint Lifecycle, & 24-Hour Escalation Engine
- **Status**: Approved & Executed (Phase 7)
- **Context**: Video processing (frame extraction, GPS synchronization, YOLO object detection, ByteTrack tracking, observation synthesis, spatial deduplication, database persistence) is computationally intensive and cannot block synchronous HTTP request threads. Additionally, citizen grievance escalation to municipal authorities requires strict administrative governance, mandatory human review prior to official dispatch, comprehensive audit logging, and an automated 24-hour escalation SLA without inventing fake identities or dispatching unverified communications.
- **Decision**:
  1. **Background Video Worker**: Adopt Celery 5.7+ with Redis broker/result backend. Support `CELERY_TASK_ALWAYS_EAGER=true` mode for zero-dependency local development and automated testing without external daemon dependencies.
  2. **Job Lifecycle & Controlled State**: Implement persistent `VideoProcessingJob` tracking 6 granular processing stages (`METADATA_INSPECTION`, `FRAME_EXTRACTION`, `GPS_SYNCHRONIZATION`, `YOLO_INFERENCE`, `BYTE_TRACKING`, `SPATIAL_DEDUPLICATION`, `PERSISTENCE`). If Phase 2 custom-trained weights (`best.pt`) are absent and `use_mock=False`, place the job into `WAITING_FOR_MODEL` state (50% progress). Never download unverified external weights or fabricate detections. Provide `use_mock=True` for complete pipeline simulation. Prevent concurrent duplicate jobs on the same video (409 Conflict).
  3. **Government Complaint Lifecycle & Mandatory Approval**: Enforce explicit grievance lifecycle states: `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `SUBMITTED`, `ACKNOWLEDGED`, `ESCALATION_PENDING`, `ESCALATED`, `RESOLVED`, `REJECTED`. Enforce mandatory human approval (`POST /approve`); unapproved `DRAFT` complaints cannot be submitted to authorities (409 Conflict). Rejections require documented justification (`POST /reject`).
  4. **Strict 24-Hour Escalation SLA**: The 24-hour escalation timer begins strictly upon confirmed `SUBMITTED` status (`escalation_deadline_utc = submitted_at + 24 hours`). Delivery or email opening does NOT constitute acknowledgement. Acknowledgement requires explicit officer confirmation (`POST /acknowledge`), which halts escalation.
  5. **Administrative Hierarchy Safety Boundary**: When 24-hour SLA expires without acknowledgement: if a verified senior officer exists in the administrative hierarchy, status transitions to `ESCALATED` and senior officer is notified; if hierarchy is unverified, status transitions to `ESCALATION_PENDING` with `requires_manual_escalation=True`. The system NEVER invents fake officer names, emails, or hierarchies.
  6. **Idempotent Notification Subsystem**: Implement `NotificationService` with `MockNotificationProvider` and `SMTPNotificationProvider`. Persist all dispatches to `NotificationLog` with unique idempotency keys. Disable real email delivery by default (`NOTIFICATION_ENABLED=false`).
  7. **Location Governance & Provenance**: Carry forward all location governance rules into complaint generation: vehicle GPS coordinates are explicitly labeled as `vehicle_observation_*` with provisional confidence radii and mandatory safety disclaimers.
  8. **Database & Alembic Migration**: Add 5 normalized tables in `alembic/versions/002_phase7_worker_and_escalation.py`: `video_processing_jobs`, `complaints`, `complaint_audit_logs`, `notification_logs`, `escalation_events`.
- **Consequences**: Complete asynchronous processing and grievance escalation engine operational. 85/85 tests passing across all 7 phases. Ready for Phase 8.

## ADR-009: Frontend Dashboard & GIS Visualization Architecture
- **Status**: Approved & Executed (Phase 8)
- **Context**: Government stakeholders, municipal engineers, and system operators require an intuitive, enterprise-grade GIS dashboard to review automated dashcam survey detections, examine vehicle telemetry, inspect spatial duplicate clusters, and manage municipal complaint lifecycles with strict human-in-the-loop governance.
- **Decision**:
  1. **Stack & Styling**: Adopt React 19 + TypeScript + Vite + Tailwind CSS (v4) with responsive sidebar layout, dark navy header/sidebar (`#0f172a`), and accessible government SaaS design patterns.
  2. **GIS & Map Engine**: Integrate Leaflet / React-Leaflet with custom SVG DivIcon markers color-coded by detection confidence (Red $\ge 85\%$, Orange $\ge 65\%$, Yellow $< 65\%$), uncertainty radius circles ($\pm 15.0$m default), and an interactive observation flyout drawer.
  3. **Strict Location Governance**: Label all map coordinates unconditionally as **"Vehicle GPS Observation Location"**; include mandatory legal disclaimers stating coordinates represent survey vehicle GNSS antenna location at time of capture, not verified defect coordinates; handle frames without synchronized GPS gracefully without fabricating positions.
  4. **Human Review Gate Preservation**: Maintain strict UI enforcement of complaint progression: `DRAFT` $\to$ `APPROVED` $\to$ `SUBMITTED`. Autonomous submission is prevented; approval modal captures reviewer identity and Pune Municipal Corporation (PMC) ward hierarchy assignments; rejection requires documented justification; submission activates the statutory 24-hour SLA countdown.
  5. **Controlled Model Weights Handling**: Explicitly display and handle `WAITING_FOR_MODEL` state across jobs and processing modals, informing operators that custom YOLO26s weights are training on the college workstation (Phase 2), while offering deterministic Mock/Heuristic detection for pipeline flow verification.
  6. **Enterprise Architecture Sections**: Implement 8 dedicated navigation views: Overview (KPIs, Recharts distributions, recent activity), Pothole Map (interactive GIS), Video Management (upload, metadata inspection, processing triggers), Processing Jobs (stage progress, auto-refresh polling), Observations (spatial telemetry, filters, grievance drafting), Complaints (review gate, audit history timeline), Escalations (24h SLA hierarchy, manual trigger, dispatch status), Settings (API health probes, model status, municipal rules).
- **Consequences**: Complete government-grade frontend dashboard operational. Clean production build verified with Vite and TypeScript compiler. 100% backend compatibility with versioned `/api/v1/` endpoints.

## ADR-010: Phase 2 Custom YOLO26s Model Audit, Validation-Driven Selection & Integration Architecture
- **Status**: Approved & Executed (Phase 2)
- **Context**: Phase 2 custom training generated candidate YOLO26s models (`baseline_yolo26s_gpu0_attempt2` and `recall_improvement_yolo26s_finetune_v1`). An authoritative audit was required to evaluate training integrity, resolve historical evaluation discrepancies, select the production checkpoint strictly using validation data, and integrate the model into the Main Project without breaking existing generic detector defaults or allowing silent mock fallbacks.
- **Decision**:
  1. **Validation-Exclusive Model Selection**: Baseline YOLO26s (`baseline_yolo26s_gpu0_attempt2`) is selected over Experiment 2 strictly on validation metrics:
     - Baseline Val mAP50-95: **0.6014** (epoch 88) vs Exp 2: **0.5093** (epoch 1).
     - Baseline Val F1 at optimal `conf=0.70`: **0.8179** vs Exp 2 at `conf=0.65`: **0.7966**.
     - Baseline cuts validation False Positives by **52.2%** (11 vs 23 FP), paramount in municipal governance to prevent bogus civic repair dispatches.
  2. **Preserved Test Reporting Evidence**: Independent test set metrics (TP=99, FP=5, FN=62, Precision=95.19%, Recall=61.49%, F1=0.7472) confirm generalization as historical reporting evidence. Test set was not used for selection, and test evaluation will not be rerun.
  3. **Discrepancy Resolution**:
     - *IoU Bug*: Line 571 in `phase2_test_prediction_audit.py` had an index typo (`box1[1]` instead of `box2[1]`) distorting IoU on 2 images; true baseline at `conf=0.25` is TP=115.
     - *Batching Stride*: Batched inference (`batch=16`) vs single-image loop shifted letterbox bilinear interpolation on 3 borderline images (`potholes434`, `potholes516`, `potholes615`); single-frame unbatched evaluation matches the Main Project's operational inference path.
  4. **Centralized Model Profile & Default Protection**: Generic defaults in `YOLODetectionAdapter` (`conf_threshold=0.25`, `iou_threshold=0.45`) are preserved. Dedicated `ProductionModelProfile` in `src/detection/config.py` binds operating thresholds `conf=0.70` and `iou=0.60` specifically to the production checkpoint.
  5. **Mock Detector Containment**: Eliminated silent fallback to `MockDetector`. `MockDetector` requires explicit `use_mock=True` or `--demo-mock`. In production runs, absent/corrupt weights raise `ModelUnavailableError` and transition jobs to `WAITING_FOR_MODEL` or `FAILED`.
  6. **Deployment & Archival**: Checkpoint deployed to `weights/best.pt` with SHA-256 `F636C46DA8CF44EF4D7AC0D9F763A2964DFD037240F0FDE8725CE5A5C2BF1D65`, archived under `models/phase2/baseline_yolo26s_gpu0_attempt2/`, with metadata ledger in `weights/model_metadata.json`.
  7. **Integration Verification**: Live inference smoke test using validation image `dataset_yolo/images/val/potholes157.png` verified detection contract compliance (predicted pothole with 0.8059 confidence). All 89 project unit/integration tests pass (100% green).
- **Consequences**: Phase 2 fully completed and production model active in Main Project. ByteTrack and Celery pipeline runner operational with live weights.


