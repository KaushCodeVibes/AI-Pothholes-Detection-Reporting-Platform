# Phase 4: Object Tracking & Spatial Deduplication Report

**Project Root:** `D:\PothHole Detection`  
**Execution Environment:** Personal Development Laptop (Windows / Python 3.13 / OpenCV 4.11 / SciPy 1.17)  
**Status:** **PHASE 4 COMPLETE** (Tracking Engine, Observation Generator, Spatial Deduplication, Test Suite & Baseline Execution Verified)  
**Pending Dependency:** Custom-trained YOLO26s weights (`best.pt`) currently training separately on the college HP workstation.

---

## 1. Executive Summary

Phase 4 establishes the temporal tracking and geospatial deduplication core of the AI Pothole Detection & Government Escalation Platform. It bridges the gap between individual frame-level vision detections and deduplicated, municipal-ready road hazard reports:

1. **Modular Detection Adapter**: Created an abstract detection contract (`BaseDetector`) with `YOLODetectionAdapter` (ready for the Phase 2 trained YOLO26s model) and `MockDetector` (for deterministic simulation and zero-dependency testing).
2. **Within-Video ByteTrack Engine**: Implemented a standalone Python/SciPy ByteTrack multi-object tracker utilizing Hungarian assignment (`scipy.optimize.linear_sum_assignment`). The tracker associates high- and low-confidence detections across frames, handles temporary occlusions, tracks velocity, and resets state between videos.
3. **Track-Level Observation Synthesis**: Aggregated frame-level bounding box tracklets into consolidated `TrackObservation` records, linking each track with its highest-confidence frame, duration, and associated vehicle GPS metadata.
4. **Spatial Deduplication Engine**: Developed a geospatial clustering module based on the Haversine distance formula to identify likely repeated observations of the same physical pothole across different passes or videos.
5. **Safety Governance Enforced**: Strictly preserved the architectural principle that vehicle GPS location $\ne$ pothole defect location. Unsynchronized or low-confidence GPS observations remain unmatched, and all multi-video candidate groups are explicitly labeled as provisional candidate clusters.
6. **Automated Verification**: Created 17 new Phase 4 unit and integration tests (36 tests total across the project), achieving a 100% pass rate in 1.04s.

---

## 2. System Architecture

```mermaid
flowchart TD
    A[Phase 3 Extracted Frames & GPS Metadata] --> B[Detection Stage: BaseDetector]
    B -->|YOLODetectionAdapter or MockDetector| C[Frame-Level Detections]
    
    C --> D[ByteTrack Tracking Engine]
    D -->|Two-Stage IoU Matching & Motion Prediction| E[Within-Video Tracks]
    
    E --> F[TrackObservationGenerator]
    A --> F
    F -->|Link Representative Coordinates & Confidence Radius| G[Track Observations]
    
    G --> H[Spatial Deduplication Engine]
    H -->|Haversine Proximity Clustering <= 20m| I[Candidate Duplicate Groups]
    H -->|Insufficient GPS Flag| J[Unmatchable Observations]
    H -->|Singletons| K[Unique Defect Observations]
    
    E --> L[(data/processed/tracks/)]
    G --> L
    I --> M[(data/processed/deduplication/)]
    J --> M
    K --> M
```

---

## 3. Component Specifications

### 3.1 Detection Interface (`src/detection/`)
- `Detection`: Immutable dataclass encapsulating pixel bounding box $(x_1, y_1, x_2, y_2)$, confidence score $[0.0, 1.0]$, frame ID, video ID, and timestamp.
- `YOLODetectionAdapter`: Adapter for Ultralytics YOLO26s. If custom weights (`best.pt`) are not present, it safely raises an informative error pointing to the ongoing Phase 2 workstation training, preventing accidental downloading of arbitrary pretrained models.
- `MockDetector`: Injects deterministic synthetic detections for automated testing and offline simulation.

### 3.2 Within-Video Tracking: ByteTrack (`src/tracking/byte_tracker.py`)
- **Algorithm**: Two-stage bipartite matching via Hungarian assignment (`scipy.optimize.linear_sum_assignment`):
  - *Stage 1*: Matches active and lost tracks with high-confidence detections (`conf >= 0.40`).
  - *Stage 2*: Matches remaining tracks with low-confidence detections (`0.10 <= conf < 0.40`), recovering occluded or blurry defects.
- **Motion Modeling**: Predicts bounding box displacement using a smoothed velocity model.
- **State Lifecycle**: Tracks transition through `NEW` $\to$ `TRACKED` $\to$ `LOST` $\to$ `REMOVED`.
- **Isolation Guarantee**: Resets tracker state between different videos; track IDs are scoped globally as `{video_id}_track_{track_id}`, preventing cross-video ID collisions.

### 3.3 Observation Generator (`src/tracking/observation_generator.py`)
- Synthesizes `STrack` objects into persistent `TrackObservation` entities.
- Extracts:
  - Observation ID (`{video_id}_obs_{track_id:04d}`).
  - First/last frame IDs and timestamps, total duration, and detection count.
  - Average confidence, maximum confidence, and best bounding box.
  - Representative GPS coordinates (favoring the frame with highest detection confidence).
  - Conservative provisional confidence radius ($r_{\text{conf}}$).
  - Explicit disclaimer note: *"Vehicle GPS observation location. Note: Vehicle position != exact road defect position."*

### 3.4 Spatial Deduplication Engine (`src/deduplication/spatial.py`)
- **Distance Metric**: Haversine formula on spherical Earth ($R = 6,371,000$ m).
- **Clustering**: Disjoint Set Union (Union-Find) clustering with configurable spatial threshold (default: $\le 20.0$ meters).
- **GPS Verification Gate**:
  - Observations with `NO_GPS_DATA`, `TIME_OUT_OF_BOUNDS`, or `UNRELIABLE_DELTA` are categorized as `INSUFFICIENT_GPS`.
  - Unmatchable observations are never forced into spatial clusters; they are preserved as distinct records with audit explanations.
- **Non-Destructive Preservation**: Original observation records are never deleted or merged away. Multi-member clusters produce a `CandidateDuplicateGroup` with member IDs, centroid coordinates, max pairwise distance, and match confidence.

---

## 4. Phase 3 Technical Review Corrections

In accordance with Phase 4 objectives, two technical details from Phase 3 were reviewed and corrected:

1. **Interpolation Terminology**:
   - The Phase 3 coordinate interpolation in `src/gps/synchronizer.py` operates via planar linear interpolation of latitude and longitude coordinates:
     $$\text{lat} = \text{lat}_1 + f \times (\text{lat}_2 - \text{lat}_1), \quad \text{lon} = \text{lon}_1 + f \times (\text{lon}_2 - \text{lon}_1)$$
   - Over short vehicle intervals ($\le 5.0$s), planar interpolation introduces negligible error ($< 1$ mm). However, calling this "geodesic interpolation" was mathematically imprecise.
   - **Correction**: Code docstrings and documentation in `src/gps/synchronizer.py` and `docs/phase-3/video_gps_pipeline.md` have been updated to explicitly state **linear latitude/longitude interpolation**.
2. **GPS Confidence Radius Qualification**:
   - The computed confidence radius:
     $$r_{\text{conf}} = \text{base\_gps\_accuracy} + (\text{gap\_sec} \times 0.5) + \text{camera\_lookahead\_est}$$
   - **Correction**: Explicitly documented as a **provisional heuristic estimate** across code comments, schema descriptions, and metadata outputs until calibrated against physical RTK-GPS or ground surveyor measurements.

---

## 5. Automated Test Suite Results

The project test suite now contains **36 automated unit and integration tests** across 8 test modules:

```text
....................................
----------------------------------------------------------------------
Ran 36 tests in 1.037s

OK
```

### Phase 4 Test Coverage (17 new tests):
- `tests/test_detection_adapter.py` (4 tests):
  - Valid detection creation and dimension/area calculations.
  - Rejection of invalid confidence scores ($> 1.0$) and inverted bounding boxes.
  - `YOLODetectionAdapter` placeholder state and informative Phase 2 notice.
  - `MockDetector` frame mapping and empty-frame fallback.
- `tests/test_byte_tracker.py` (5 tests):
  - Pairwise IoU matrix calculation (identical vs disjoint boxes).
  - Single object tracking across 5 sequential frames (track ID persistence).
  - Multiple distinct objects in the same frame maintaining independent IDs.
  - Temporary missed detection recovery (tracklet preserved across 1-frame gap).
  - Tracker reset between videos (global track ID uniqueness).
- `tests/test_observation_generator.py` (2 tests):
  - Track observation synthesis with linked GPS metadata.
  - Graceful handling of observations without GPS (`NO_GPS_DATA`).
- `tests/test_spatial_deduplication.py` (4 tests):
  - Haversine distance accuracy (identical points and known latitude displacement).
  - Cross-video proximity clustering for observations within 20m.
  - Rejection of distant observations ($> 20$m) into distinct singletons.
  - Exclusion of observations with insufficient GPS (`NO_GPS_DATA`, `UNRELIABLE_DELTA`).

---

## 6. Execution Results on Baseline Dashcam Videos

The full detection, tracking, and spatial deduplication pipeline was executed across all 3 source videos:

```bash
python scripts/run_tracking_pipeline.py --all-videos --demo-mock --deduplicate
```

### Execution Metrics:
- **`cityRoad_potHoles-side`** (25 frames): 10 detections $\to$ 2 within-video tracks $\to$ 2 track observations.
- **`cityRoad_potHoles`** (22 frames): 10 detections $\to$ 2 within-video tracks $\to$ 2 track observations.
- **`ruralRoad_potHoles`** (9 frames): 6 detections $\to$ 2 within-video tracks $\to$ 2 track observations.
- **Total Processed**: 56 frames, 26 detections, 6 track observations in **1.8 seconds**.

### Spatial Deduplication Audit:
- **Total Observations Analyzed**: 6
- **Candidate Duplicate Groups**: 0
- **Unmatchable Observations (Insufficient GPS)**: 6
- **Safety Compliance**: Because baseline dashcam videos currently lack physical GPS tracks, all 6 observations were correctly marked `Missing or unreliable GPS synchronization` in `data/processed/deduplication/spatial_deduplication_report.json`. Zero fake coordinates were generated, and no false duplicate groups were created.

---

## 7. CLI Usage Guide

The pipeline can be executed via [`scripts/run_tracking_pipeline.py`](file:///D:/PothHole%20Detection/scripts/run_tracking_pipeline.py):

### Run Tracking on All Videos with Mock Detections & Spatial Deduplication:
```powershell
python scripts/run_tracking_pipeline.py --all-videos --demo-mock --deduplicate
```

### Run Tracking on a Specific Video:
```powershell
python scripts/run_tracking_pipeline.py --video-id cityRoad_potHoles --demo-mock
```

### Run Tracking with Custom-Trained YOLO Weights (Once Phase 2 Completes):
```powershell
python scripts/run_tracking_pipeline.py `
  --video-id cityRoad_potHoles `
  --weights runs/detect/train/weights/best.pt `
  --deduplicate `
  --spatial-thresh 20.0
```

---

## 8. Known Limitations & Phase 2 Dependencies

1. **Custom Weights Dependency**: Real vision inference requires the custom-trained YOLO26s weights (`best.pt`) currently being trained on the college HP workstation. The `YOLODetectionAdapter` is fully implemented and ready to receive these weights.
2. **Camera Calibration**: Spatial deduplication uses vehicle GPS positions as an observation location proxy. Exact pothole localization on the road plane requires camera extrinsics (height, pitch angle, focal length) or visual odometry, which is planned for future platform iterations.
3. **Hardware GPS Logging**: Real-world spatial deduplication across driving passes will be verified when synchronized GPS tracks are recorded during live field trials.
