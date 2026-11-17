# Dataset Cleaning Report — Phase 1, Checkpoint 2

## 1. Executive Summary

- **Operation**: Creation of separate, standardized working dataset in `Dataset_Cleaned/`.
- **Original Dataset**: 100% preserved in `Dataset/` without any modifications, moves, or deletions.
- **Approved Decisions Executed**:
  - **DEC-01 (Boundary Clamping)**: Applied 1-based inclusive Pascal VOC coordinate policy. Clamped 19 boxes with `xmin=0 -> 1`, 5 boxes with `ymin=0 -> 1`, and 1 box with `xmax=401 -> 400`.
  - **DEC-03 (False Annotation Exclusion)**: Excluded `potholes58.xml` Object 2 (1x2 px click artifact at 273, 164).
  - **DEC-04 & DEC-06 (Data Preservation)**: Preserved all other 1,739 bounding boxes, including tiny boxes, extreme aspect ratios, dense scenes, and all 180 low-contrast images.

## 2. Quantitative Summary

| Entity | Raw Dataset (`Dataset/`) | Cleaned Dataset (`Dataset_Cleaned/`) | Delta |
|---|---|---|---|
| Images | 665 | 665 | 0 (100% retained) |
| Annotation XMLs | 665 | 665 | 0 (100% retained) |
| Total Bounding Boxes | 1740 | 1739 | -1 (Excluded false artifact) |
| Boundary Violations | 25 | **0** | **-25 (100% resolved)** |
| Invalid Geometry Boxes | 0 | **0** | 0 |

## 3. Specific Actions Applied

### A. Excluded Annotation (1 Object)
- **File**: `potholes58.xml`, **Object Index**: `2`
- **Original Coordinates**: `[273, 164, 273, 165]` (Image size: 400x300)
- **Reason**: False single-click point artifact located 12 px to the right of the primary pothole.
- **Resulting Object Count in Cleaned XML**: Reduced from 3 to 2.

### B. Clamped Boundary Annotations (25 Objects)
- **xmin = 0 -> 1**: 19 objects across 17 files (`potholes8`, `14`, `37`, `75`, `120`, `127`, `196`, `207`, `210`, `301`, `302`, `380`, `383`, `483` [2 objs], `537`, `575`, `580`, `584`).
- **ymin = 0 -> 1**: 5 objects across 4 files (`potholes477`, `483` [2 objs], `525`, `625`).
- **xmax = 401 -> 400**: 1 object (`potholes214.xml` Object 11 on 400x148 image).

Full itemized change ledger is available in [`cleaning_changelog.csv`](cleaning_changelog.csv).
