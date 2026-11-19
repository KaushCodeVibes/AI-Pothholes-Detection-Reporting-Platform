# Phase 3: Video Frame Extraction & GPS Synchronization Report

**Project Root:** `D:\PothHole Detection`  
**Execution Environment:** Personal Development Laptop (Windows / Python 3.13 / OpenCV 4.11)  
**Status:** **PHASE 3 COMPLETE** (Modular Engine, OpenCV Extractor, Parsers, Synchronizer, Test Suite, CLI & Execution against all 3 source videos)  
**Hardware/Real-world Pending:** Physical GPS hardware device selection and real-world synchronized track logging (to be acquired during vehicle road trials).

---

## 1. Executive Summary

Phase 3 establishes the ingestion and spatiotemporal positioning layer for the AI Pothole Detection & Government Escalation Platform. It translates continuous dashcam video streams into discrete, uniquely identified image frames with synchronized geographic positioning metadata suitable for downstream YOLO defect detection (Phase 2 model) and ByteTrack object tracking (Phase 4).

### Key Accomplishments:
1. **Source Video Audit & Inspection**: Verified all 3 original dashcam videos in `Dataset/Videos/` (100% readable, H.264 encoded, 640×360 resolution, 54.3 seconds total).
2. **Resource-Efficient OpenCV Frame Extractor**: Implemented sequential, zero-drift frame sampling supporting configurable intervals (seconds or frame steps), resolution resizing, and deterministic frame IDs (`{video_id}_f{frame_number:06d}`).
3. **Modular Zero-Dependency GPS Engine**: Built GPX and CSV track parsers using Python standard library (`xml.etree.ElementTree`, `csv`, `datetime`) with auto-detecting column mappings and ISO 8601/epoch timestamp converters.
4. **Trajectory Synchronization & Spatial Interpolation**: Implemented linear coordinate interpolation, circular heading interpolation (across the $0^\circ \leftrightarrow 360^\circ$ boundary), strict temporal bounds checking, and unreliability thresholding.
5. **Safety Governance & Disclaimer Enforcement**: Enforced the core architectural rule: **vehicle GPS coordinate $\ne$ pothole coordinate**. Computed confidence radii ($r_{\text{conf}}$) and explicit metadata disclaimers.
6. **Comprehensive Unit & Integration Test Suite**: 19 unit and integration tests passing in 0.68s.
7. **End-to-End Pipeline Execution**: Processed all 3 original dashcam videos at 1.0 fps sampling (producing 56 high-quality frames and complete JSON/CSV metadata).

---

## 2. Video Processing Architecture

```mermaid
flowchart TD
    A[Dashcam MP4 Video] --> B[OpenCV VideoFrameExtractor]
    B -->|Configurable Sampling: e.g. 1.0 fps| C[Sampled Frame Images: .jpg / .png]
    B -->|Exact Frame Index & Elapsed Seconds| D[Frame Records]
    
    E[GPS Track: .gpx or .csv] --> F[Modular GPS Parser: GPX / CSV]
    F -->|Validated & Sorted Fixes| G[GPSSynchronizer]
    H[Video Recording Start Timestamp] --> G
    
    D --> G
    G -->|Temporal Alignment & Linear Lat/Lon Interpolation| I[GPS Matching Result]
    
    C --> J[(data/processed/frames/)]
    D --> K[Consolidated Frame Metadata]
    I --> K
    K --> L[(data/processed/metadata/*.json)]
    K --> M[(data/processed/metadata/*.csv)]
    K --> N[(data/processed/metadata/*_summary.json)]
```

---

## 3. Source Video Inventory & Inspection

All three original videos in `Dataset/Videos/` were inspected and verified:

| Video ID | Filename | Resolution | FPS | Total Frames | Duration | Codec | File Size |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `cityRoad_potHoles-side` | `cityRoad_potHoles-side.mp4` | 640×360 | 25.00 | 608 | 24.32 s | H.264 | 4.43 MB |
| `cityRoad_potHoles` | `cityRoad_potHoles.mp4` | 640×360 | 23.98 | 525 | 21.90 s | H.264 | 4.01 MB |
| `ruralRoad_potHoles` | `ruralRoad_potHoles.mp4` | 640×360 | 25.00 | 202 | 8.08 s | H.264 | 1.47 MB |
| **Total** | **3 Videos** | **640×360** | **~24.7** | **1,335** | **54.30 s** | **H.264** | **9.91 MB** |

*Note: All original video files in `Dataset/Videos/` remain strictly unmodified and read-only.*

---

## 4. GPS Synchronization & Safety Governance

### 4.1 Synchronization Status Classification (`SyncStatus`)

Every extracted frame is assigned a definitive `gps_sync_status`:

| Status Code | Condition | Coordinate Output | Description |
| :--- | :--- | :---: | :--- |
| `EXACT_MATCH` | Frame time matches GPS fix within $\le 0.05$ s | Latitude & Longitude | Direct match with GPS receiver position. |
| `INTERPOLATED` | Frame time is between two fixes with gap $\le 5.0$ s | Interpolated Lat & Lon | Linear trajectory interpolation. |
| `TIME_OUT_OF_BOUNDS` | Frame time is before first or after last GPS fix | `null` | Video extended beyond active GPS track. |
| `UNRELIABLE_DELTA` | Gap between bounding GPS fixes $> 5.0$ s | `null` | GPS signal dropout or loss of satellite fix. |
| `NO_GPS_DATA` | No GPS track provided or video start time missing | `null` | Real-world baseline when GPS is unattached. |

### 4.2 Safety Principles: Vehicle Position vs. Pothole Location

> [!CAUTION]
> **Defect Positioning Rule:**
> A vehicle GPS receiver records the location of the **vehicle**, not the road surface defect. Potholes are situated ahead of the vehicle in the camera's field of view (typically 5 to 25 meters).
> 
> Therefore:
> 1. Raw GPS coordinates are never labeled as "pothole coordinates" — they are explicitly labeled as vehicle receiver positions.
> 2. Every synchronized record includes a provisional `confidence_radius_m` calculated as a heuristic estimate:
>    $$r_{\text{conf}} = \text{base\_gps\_accuracy} + (\text{gap\_sec} \times 0.5) + \text{camera\_lookahead\_est}$$
>    *(Note: This confidence radius is a provisional heuristic estimate until calibrated against physical RTK-GPS or ground surveyor measurements).*
> 3. Downstream Phase 4 (spatial tracking & deduplication) uses this confidence radius to prevent premature clustering and avoid treating vehicle coordinates as pinpoint ground truth.

---

## 5. Output Metadata Schema

Frame metadata is emitted simultaneously in JSON and CSV formats under `data/processed/metadata/`.

### Field Definitions:
- `video_id` *(string)*: Identifier derived from the video file stem.
- `frame_id` *(string)*: Deterministic unique frame ID, e.g. `cityRoad_potHoles_f000024`.
- `frame_number` *(integer)*: 0-indexed integer frame position in the source video.
- `elapsed_time_sec` *(float)*: Exact elapsed time in seconds from video start.
- `absolute_timestamp` *(string / null)*: ISO 8601 UTC timestamp if video start time is configured.
- `latitude` *(float / null)*: WGS84 decimal latitude (rounded to 7 decimals, ~1 cm precision).
- `longitude` *(float / null)*: WGS84 decimal longitude (rounded to 7 decimals, ~1 cm precision).
- `altitude_m` *(float / null)*: Altitude in meters above mean sea level.
- `speed_mps` *(float / null)*: Instantaneous vehicle speed in meters per second.
- `heading_deg` *(float / null)*: Vehicle heading in degrees $[0.0, 360.0)$.
- `gps_sync_status` *(string)*: Status from the `SyncStatus` enumeration.
- `gps_time_delta_sec` *(float / null)*: Delta to nearest discrete GPS fix.
- `gps_confidence_radius_m` *(float / null)*: Estimated spatial uncertainty radius in meters.
- `image_width` *(integer)*: Image width in pixels.
- `image_height` *(integer)*: Image height in pixels.
- `file_path` *(string)*: Local path to the extracted image file.
- `file_size_bytes` *(integer)*: Image size in bytes.
- `notes` *(string)*: Synchronization and disclaimer notes.

---

## 6. Execution Results on Source Dashcam Videos

The extraction pipeline was executed with standard sampling rate `1.0 fps` across all 3 source videos:

### Extraction Summary:
- **`cityRoad_potHoles-side.mp4`**:
  - Sampled: 25 frames (from 608 total frames).
  - Duration: 24.32 s.
  - Output: `data/processed/frames/cityRoad_potHoles-side/`
  - Output Metadata: `cityRoad_potHoles-side_frames.json`, `cityRoad_potHoles-side_frames.csv`, `cityRoad_potHoles-side_summary.json`.
  - GPS Status: 25 frames marked `NO_GPS_DATA` (clean null coordinates, no fake coordinates).
- **`cityRoad_potHoles.mp4`**:
  - Sampled: 22 frames (from 525 total frames).
  - Duration: 21.90 s.
  - Output: `data/processed/frames/cityRoad_potHoles/`
  - Output Metadata: `cityRoad_potHoles_frames.json`, `cityRoad_potHoles_frames.csv`, `cityRoad_potHoles_summary.json`.
  - GPS Status: 22 frames marked `NO_GPS_DATA`.
- **`ruralRoad_potHoles.mp4`**:
  - Sampled: 9 frames (from 202 total frames).
  - Duration: 8.08 s.
  - Output: `data/processed/frames/ruralRoad_potHoles/`
  - Output Metadata: `ruralRoad_potHoles_frames.json`, `ruralRoad_potHoles_frames.csv`, `ruralRoad_potHoles_summary.json`.
  - GPS Status: 9 frames marked `NO_GPS_DATA`.

**Total Extracted:** 56 frames across 3 videos in **3.8 seconds**.

### Synthetic GPS Validation Run:
To rigorously test coordinate synchronization against realistic driving motion, `cityRoad_potHoles.mp4` was processed with `tests/fixtures/synthetic_track.gpx` and `--start-time 2026-11-19T10:00:00Z`:
- Total Frames: 22.
- `EXACT_MATCH`: 1 frame.
- `INTERPOLATED`: 13 frames.
- `UNRELIABLE_DELTA`: 8 frames (deliberately inserted 8-second dropout gap correctly detected).
- Total Synchronized with Coordinates: 14 frames.
- Bounding Box: Latitude $[12.9715987, 12.9722672]$, Longitude $[77.5945627, 77.5952312]$.
- Mean Estimated Confidence Radius: ~11.5 meters (accounting for camera lookahead + receiver accuracy).

---

## 7. Automated Test Suite Results

The automated test suite in `tests/` executes 19 unit and integration tests across all modules:

```text
...................
----------------------------------------------------------------------
Ran 19 tests in 0.677s

OK
```

### Test Coverage Details:
- `tests/test_gps_parser.py` (5 tests):
  - ISO 8601 UTC ('Z') parsing.
  - Timezone offset (+05:30) parsing.
  - Unix epoch numeric timestamps.
  - GPX 1.1 XML parsing, trackpoint ordering, namespaces, elevation, and speed.
  - CSV parsing with comment lines, varied header names, and unit conversions.
  - Automatic format detector and error handling.
- `tests/test_gps_synchronizer.py` (6 tests):
  - `NO_GPS_DATA` safe fallback when uninitialized.
  - `EXACT_MATCH` boundary verification.
  - `INTERPOLATED` linear interpolation accuracy.
  - `UNRELIABLE_DELTA` rejection when gap $> 5.0$ s.
  - `TIME_OUT_OF_BOUNDS` for frames before start and after end.
  - Circular heading interpolation across $360^\circ$ boundary.
- `tests/test_frame_extractor.py` (4 tests):
  - OpenCV video inspection (resolution, fps, duration, frame count).
  - Sampling interval extraction (1.0s interval).
  - Sampling step extraction (every N frames).
  - Resolution resizing and JPEG/PNG encoding verification.
- `tests/test_video_pipeline.py` (4 tests):
  - Full end-to-end processing with synthetic video + GPX track.
  - Verification of JSON and CSV metadata integrity.
  - Full end-to-end processing without GPS (clean null handling).
  - Summary metrics calculation and geographical bounds.

---

## 8. CLI Usage Guide

The pipeline can be executed via the dedicated runner [`scripts/run_video_pipeline.py`](file:///D:/PothHole%20Detection/scripts/run_video_pipeline.py):

### Basic Video Extraction (No GPS):
```powershell
python scripts/run_video_pipeline.py --video Dataset/Videos --fps 1.0
```

### Single Video Extraction with Configurable Step and PNG Format:
```powershell
python scripts/run_video_pipeline.py --video Dataset/Videos/cityRoad_potHoles.mp4 --step 25 --format png
```

### Video Extraction with GPX or CSV GPS Track:
```powershell
python scripts/run_video_pipeline.py `
  --video Dataset/Videos/cityRoad_potHoles.mp4 `
  --gps tests/fixtures/synthetic_track.gpx `
  --start-time 2026-11-19T10:00:00Z `
  --fps 1.0 `
  --output-dir data/processed
```

---

## 9. Phase Status & Pending Items

| Item | Status | Notes |
| :--- | :---: | :--- |
| Video Frame Extraction Engine | **COMPLETE ✅** | OpenCV-based, configurable fps/step/resolution |
| Modular GPS Parsers (GPX & CSV) | **COMPLETE ✅** | Zero dependencies, standard library XML & CSV |
| GPS Temporal Synchronizer | **COMPLETE ✅** | Interpolation, bounds checking, confidence radius |
| Frame Metadata Schemas (JSON & CSV) | **COMPLETE ✅** | Standardized, auditable metadata records |
| Verification Test Suite | **COMPLETE ✅** | 19/19 tests passing |
| Baseline Dashcam Video Processing | **COMPLETE ✅** | All 3 videos processed at 1.0 fps (56 frames) |
| Physical GPS Hardware Device | **PENDING ⏳** | Awaiting selection of physical GPS logger / mobile app |
| Real-World Field GPS Tracks | **PENDING ⏳** | To be recorded during physical vehicle drive trials |
