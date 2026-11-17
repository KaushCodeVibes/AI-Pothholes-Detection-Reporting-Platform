# Final Coordinate Convention & Boundary Verification Report

## 1. Executive Summary

- **Dataset Audit Scope**: 665 Pascal VOC XML annotations, 1,740 total bounding boxes.
- **Inspection Mode**: Strict READ-ONLY. Zero original files modified or converted.
- **Strict Pascal VOC Validity**: 1715 valid boxes, 25 invalid boxes.
- **Integrity Identity**: `Total (1740) = Valid (1715) + Invalid (25)` confirmed.

## 2. Reconciliation of Defect Counts & Zero-Coordinate Inventory

### A. Exact Counts
- **Objects violating `xmin < 1` only**: **19**
- **Objects violating `ymin < 1` only**: **5**
- **Objects violating both `xmin < 1` and `ymin < 1`**: **0**
- **Total unique zero-coordinate objects**: **24**
- **Total coordinate-level zero values**: **24**

### B. Discrepancy Reconciliation
In the preceding turn's text summary, the breakdown was stated as `xmin = 0: 18 boxes` and `ymin = 0: 6 boxes`. The exact calculation is **19 boxes with xmin = 0** and **5 boxes with ymin = 0**.

**Root Cause of Previous Text Mismatch**:
`potholes483.xml` contains four boundary-defective objects: two on X (`obj 1` at xmin=0, `obj 7` at xmin=0) and two on Y (`obj 3` at ymin=0, `obj 5` at ymin=0). During text compilation, one object from the `xmin=0` list was inadvertently transcribed into the `ymin=0` group (yielding 18 and 6 instead of 19 and 5). The sum of unique zero-coordinate objects has always been exactly 24.

Zero objects exhibit both `xmin = 0` and `ymin = 0` simultaneously. The complete object-level inventory is stored in [`zero_coordinate_inventory.csv`](zero_coordinate_inventory.csv).

## 3. Inventory Table of All Zero-Coordinate Bounding Boxes

| # | XML Filename | Obj Index | [xmin, ymin, xmax, ymax] | Image Dims | Axis Violated |
|---|---|---|---|---|---|
| 1 | `potholes120.xml` | 1 | `[0, 79, 79, 146]` | 400x400 | **xmin == 0** |
| 2 | `potholes127.xml` | 2 | `[0, 306, 69, 374]` | 400x400 | **xmin == 0** |
| 3 | `potholes14.xml` | 2 | `[0, 1, 43, 34]` | 400x400 | **xmin == 0** |
| 4 | `potholes196.xml` | 1 | `[0, 331, 88, 400]` | 400x400 | **xmin == 0** |
| 5 | `potholes207.xml` | 1 | `[0, 37, 75, 67]` | 400x400 | **xmin == 0** |
| 6 | `potholes210.xml` | 2 | `[0, 7, 38, 29]` | 400x400 | **xmin == 0** |
| 7 | `potholes301.xml` | 4 | `[0, 45, 29, 62]` | 400x400 | **xmin == 0** |
| 8 | `potholes302.xml` | 1 | `[0, 100, 25, 134]` | 400x400 | **xmin == 0** |
| 9 | `potholes37.xml` | 1 | `[0, 229, 182, 338]` | 400x400 | **xmin == 0** |
| 10 | `potholes380.xml` | 2 | `[0, 117, 27, 131]` | 400x400 | **xmin == 0** |
| 11 | `potholes383.xml` | 1 | `[0, 109, 25, 132]` | 400x400 | **xmin == 0** |
| 12 | `potholes477.xml` | 3 | `[193, 0, 210, 11]` | 400x400 | **ymin == 0** |
| 13 | `potholes483.xml` | 1 | `[0, 26, 20, 38]` | 400x400 | **xmin == 0** |
| 14 | `potholes483.xml` | 3 | `[47, 0, 65, 6]` | 400x400 | **ymin == 0** |
| 15 | `potholes483.xml` | 5 | `[20, 0, 39, 6]` | 400x400 | **ymin == 0** |
| 16 | `potholes483.xml` | 7 | `[0, 2, 9, 8]` | 400x400 | **xmin == 0** |
| 17 | `potholes525.xml` | 3 | `[229, 0, 266, 23]` | 400x400 | **ymin == 0** |
| 18 | `potholes537.xml` | 2 | `[0, 191, 43, 227]` | 400x400 | **xmin == 0** |
| 19 | `potholes575.xml` | 3 | `[0, 313, 57, 368]` | 400x400 | **xmin == 0** |
| 20 | `potholes580.xml` | 1 | `[0, 120, 55, 173]` | 400x400 | **xmin == 0** |
| 21 | `potholes584.xml` | 3 | `[0, 94, 79, 156]` | 400x400 | **xmin == 0** |
| 22 | `potholes625.xml` | 2 | `[307, 0, 392, 27]` | 400x400 | **ymin == 0** |
| 23 | `potholes75.xml` | 4 | `[0, 16, 112, 79]` | 400x400 | **xmin == 0** |
| 24 | `potholes8.xml` | 2 | `[0, 71, 33, 115]` | 400x400 | **xmin == 0** |

## 4. Coordinate Convention Investigation & Tool Provenance

- **XML Metadata Inspection**:
  - Root tag: `<annotation>` across all 665 files.
  - Metadata tags present: `<folder>`, `<filename>`, `<size>`, `<segmented>`, `<object>` (`name`, `pose`, `truncated`, `occluded`, `difficult`, `bndbox`).
  - Metadata tags absent: `<source>`, `<database>`, `<annotation_tool>`.
  - XML comments / signatures: 0 comments across all 665 files.
  - External documentation: No dataset README, schema definition, or export configuration exists in the workspace.
- **Status of Coordinate Convention**:
  - **Formally UNVERIFIED** at the tool provenance level.
  - The dataset displays mixed conventions: 24 boxes anchor at coordinate `0`, while numerous other boxes reach the maximum dimension `width` or `height` (e.g. 400), and 1 box exceeds it (`401 > 400`).
  - Zero coordinates cannot be assumed valid without explicit standardization.

## 5. Final Verified Bounding Box Counts

| Metric | Count | Percentage |
|---|---|---|
| **Total Bounding Boxes** | **1740** | **100.00%** |
| **Valid boxes (Strict Pascal VOC: 1 <= coord <= dim)** | **1715** | **98.56%** |
| **Invalid boxes (Strict Pascal VOC)** | **25** | **1.44%** |
| — Unique boxes with `xmin == 0` | 19 | 1.09% |
| — Unique boxes with `ymin == 0` | 5 | 0.29% |
| — Unique boxes with both `xmin == 0` and `ymin == 0` | 0 | 0.00% |
| — Unique boxes with `xmax > width` | 1 (`potholes214.xml`) | 0.06% |
| **Total unique boundary-violating boxes** | **25** | **1.44%** |
| **Boxes with inverted or zero-sized geometry** | **0** | **0.00%** |
| **Tiny but geometrically valid boxes (< 1% image area)** | **536** | **31.25% of valid** |

### Verification Equation Check
$$\text{Total Boxes} = \text{Valid Boxes} + \text{Invalid Boxes} \implies 1740 = 1715 + 25 \quad (\text{Verified True})$$
