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
