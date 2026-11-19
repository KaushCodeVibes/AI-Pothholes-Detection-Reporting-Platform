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
