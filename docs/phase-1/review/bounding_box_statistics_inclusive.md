# Bounding Box Audit & Statistics — Pascal VOC 1-Based Inclusive Coordinates

## 1. Coordinate Convention Specification

- **Pixel Indexing**: 1-based inclusive (`1 <= coordinate <= dimension`)
- **Formulas**:
  - `width = xmax - xmin + 1`
  - `height = ymax - ymin + 1`
  - `area = width * height`
  - `normalized_area = (width * height) / (image_width * image_height)`
- **Validity Criteria**:
  - `1 <= xmin <= xmax <= image_width`
  - `1 <= ymin <= ymax <= image_height`

## 2. Global Recalculation Results

| Metric | Count |
|---|---|
| Total annotations scanned | 665 |
| Total bounding boxes | 1740 |
| **Geometrically valid boxes** | **1715** |
| **Defective boxes** | **25** |

## 3. Defective Bounding Boxes Analysis

| File | Object Index | Coordinates [xmin, ymin, xmax, ymax] | Image Size | Issue |
|---|---|---|---|---|
| `potholes120.xml` | 1 | `[0, 79, 79, 146]` | 400x400 | **xmin(0.0) < 1** |
| `potholes127.xml` | 2 | `[0, 306, 69, 374]` | 400x400 | **xmin(0.0) < 1** |
| `potholes14.xml` | 2 | `[0, 1, 43, 34]` | 400x400 | **xmin(0.0) < 1** |
| `potholes196.xml` | 1 | `[0, 331, 88, 400]` | 400x400 | **xmin(0.0) < 1** |
| `potholes207.xml` | 1 | `[0, 37, 75, 67]` | 400x400 | **xmin(0.0) < 1** |
| `potholes210.xml` | 2 | `[0, 7, 38, 29]` | 400x400 | **xmin(0.0) < 1** |
| `potholes214.xml` | 11 | `[312, 130, 401, 148]` | 400x148 | **xmax(401.0) > img_width(400)** |
| `potholes301.xml` | 4 | `[0, 45, 29, 62]` | 400x400 | **xmin(0.0) < 1** |
| `potholes302.xml` | 1 | `[0, 100, 25, 134]` | 400x400 | **xmin(0.0) < 1** |
| `potholes37.xml` | 1 | `[0, 229, 182, 338]` | 400x400 | **xmin(0.0) < 1** |
| `potholes380.xml` | 2 | `[0, 117, 27, 131]` | 400x400 | **xmin(0.0) < 1** |
| `potholes383.xml` | 1 | `[0, 109, 25, 132]` | 400x400 | **xmin(0.0) < 1** |
| `potholes477.xml` | 3 | `[193, 0, 210, 11]` | 400x400 | **ymin(0.0) < 1** |
| `potholes483.xml` | 1 | `[0, 26, 20, 38]` | 400x400 | **xmin(0.0) < 1** |
| `potholes483.xml` | 3 | `[47, 0, 65, 6]` | 400x400 | **ymin(0.0) < 1** |
| `potholes483.xml` | 5 | `[20, 0, 39, 6]` | 400x400 | **ymin(0.0) < 1** |
| `potholes483.xml` | 7 | `[0, 2, 9, 8]` | 400x400 | **xmin(0.0) < 1** |
| `potholes525.xml` | 3 | `[229, 0, 266, 23]` | 400x400 | **ymin(0.0) < 1** |
| `potholes537.xml` | 2 | `[0, 191, 43, 227]` | 400x400 | **xmin(0.0) < 1** |
| `potholes575.xml` | 3 | `[0, 313, 57, 368]` | 400x400 | **xmin(0.0) < 1** |
| `potholes580.xml` | 1 | `[0, 120, 55, 173]` | 400x400 | **xmin(0.0) < 1** |
| `potholes584.xml` | 3 | `[0, 94, 79, 156]` | 400x400 | **xmin(0.0) < 1** |
| `potholes625.xml` | 2 | `[307, 0, 392, 27]` | 400x400 | **ymin(0.0) < 1** |
| `potholes75.xml` | 4 | `[0, 16, 112, 79]` | 400x400 | **xmin(0.0) < 1** |
| `potholes8.xml` | 2 | `[0, 71, 33, 115]` | 400x400 | **xmin(0.0) < 1** |

## 4. Re-evaluation of Specific Cases

### A. `potholes58.xml` (Object 2)
- **Coordinates**: `xmin=273, ymin=164, xmax=273, ymax=165`
- **Image Dimensions**: `400 x 300 px`
- **Inclusive Dimensions**: `width = 273 - 273 + 1 = 1 px`, `height = 165 - 164 + 1 = 2 px`
- **Area**: `1 * 2 = 2 px²` (`0.0017%` of image area)
- **Validity**: `1 <= 273 <= 273 <= 400` and `1 <= 164 <= 165 <= 300` are **satisfied**. The box is **GEOMETRICALLY VALID** under inclusive 1-based pixel coordinates.
- **Classification**: Classified as a **tiny / suspicious annotation** (likely a click artifact 12 px right of Object 0, as confirmed visually). It is NOT geometrically invalid.

### B. `potholes214.xml` (Object 11)
- **Coordinates**: `xmin=312, ymin=130, xmax=401, ymax=148`
- **Image Dimensions**: `400 x 148 px`
- **Inclusive Dimensions**: `width = 401 - 312 + 1 = 90 px`, `height = 148 - 130 + 1 = 19 px`
- **Area**: `90 * 19 = 1710 px²`
- **Validity**: `xmax=401 > image_width(400)` fails validity. This box is confirmed **OUT-OF-BOUNDS** by 1 pixel.

## 5. Explanation of Previous 1,739 vs 1,740 Discrepancy

- In the initial script, bounding-box width and height were calculated using the standard continuous/exclusive offset `xmax - xmin` and `ymax - ymin`.
- For Object 2 in `potholes58.xml` (`xmin=273, xmax=273`), that yielded `width = 0` and `area = 0`. The categorization logic excluded zero-area boxes, resulting in `577 + 611 + 551 = 1,739` categorized boxes.
- Under Pascal VOC 1-based inclusive coordinates (`width = xmax - xmin + 1`), Object 2 has `width = 1`, `height = 2`, `area = 2 px² > 0`.
- All **1715 geometrically valid boxes** are now accounted for in the size distribution.

## 6. Revised Bounding Box Size Distribution (All 1,739 Valid Boxes)

| Category | Area % Range | Count | Percentage |
|---|---|---|---|
| **Small** | `< 1%` of image | **536** | **31.25%** |
| **Medium** | `1% – 5%` of image | **623** | **36.33%** |
| **Large** | `>= 5%` of image | **556** | **32.42%** |
| **Total Valid** | | **1715** | **100.00%** |

## 7. Revised Dimension Statistics

| Metric | Width (px) | Height (px) | Area (px²) | Normalized Area |
|---|---|---|---|---|
| Min | 1.0 | 2.0 | 2.0 | 0.000017 |
| Max | 540.0 | 299.0 | 139872.0 | 0.857059 |
| Mean | 109.82 | 56.37 | 9606.72 | 0.068254 |
| Median | 82.0 | 41.0 | 3300.0 | 0.022534 |
| Std Dev | 90.59 | 48.81 | 16543.09 | 0.117998 |
