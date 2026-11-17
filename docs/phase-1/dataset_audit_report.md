# Dataset Audit Report — Phase 1, Checkpoint 1

**Generated**: Audit script run

**Dataset Root**: `D:\PothHole Detection\Dataset`

## 1. Image Inventory

| Metric | Value |
|--------|-------|
| Total image files | 665 |
| Readable images | 665 |
| Corrupted / unreadable | 0 |
| Format(s) | .png |
| Width range | 300 – 600 px |
| Height range | 140 – 533 px |
| Unique resolutions | 117 |
| File size range | 108.3 KB – 963.0 KB |
| Median file size | 277.7 KB |

Full details: [`image_inventory.csv`](image_inventory.csv)

## 2. Annotation Audit

| Metric | Value |
|--------|-------|
| Annotation format | Pascal VOC XML |
| Total annotation files | 665 |
| Empty annotations | 0 |
| Parse errors | 0 |
| Images without annotation | 0 |
| Annotations without image | 0 |
| Total bounding boxes | 1740 |
| Invalid boxes (geometry) | 1 |
| Out-of-bounds boxes | 1 |
| Objects/image — min | 1 |
| Objects/image — max | 19 |
| Objects/image — mean | 2.62 |
| Objects/image — median | 2.0 |

### Class Distribution

| Class | Count | Percentage |
|-------|-------|------------|
| pothole | 1740 | 100.0% |

Full details: [`annotation_audit.csv`](annotation_audit.csv)

## 3. Bounding Box Size Distribution

| Metric | Width (px) | Height (px) | Area (norm.) |
|--------|-----------|------------|-------------|
| Min | 9.0 | 2.0 | 0.0001 |
| Max | 539.0 | 298.0 | 0.8523 |
| Mean | 108.1 | 55.1 | 0.0664 |
| Median | 80.0 | 40.0 | 0.0214 |
| Std Dev | 90.3 | 48.6 | 0.1165 |

**Size categories** (by normalized area):
- Small (< 1% of image): 577 (33.2%)
- Medium (1–5% of image): 611 (35.1%)
- Large (> 5% of image): 551 (31.7%)

## 4. Duplicate Detection

| Metric | Value |
|--------|-------|
| Exact duplicate groups | 0 |
| Files in exact duplicates | 0 |
| Perceptual near-dup groups | 0 |
| pHash threshold | Hamming distance ≤ 4 |

Full details: [`duplicate_report.csv`](duplicate_report.csv)

## 5. Image Quality Analysis

| Metric | Count | Threshold |
|--------|-------|-----------|
| Blurry | 1 | Laplacian var < 100.0 |
| Dark | 0 | Mean brightness < 50.0 |
| Overexposed | 0 | Mean brightness > 200.0 |
| Low contrast | 180 | Std dev < 30.0 |
| Unusual aspect ratio | 3 | AR < 0.5 or AR > 2.5 |

**Blurry images** (first 20): `potholes483.png`

Full details: [`image_quality_report.csv`](image_quality_report.csv)

## 6. Video Metadata

See [`video_audit_report.md`](video_audit_report.md) for full details.

| Filename | Size | Resolution | FPS | Duration |
|----------|------|------------|-----|----------|
| cityRoad_potHoles-side.mp4 | 4.4 MB | 640x360 | 25.0 | 24.32s |
| cityRoad_potHoles.mp4 | 4.0 MB | 640x360 | 23.98 | 21.9s |
| ruralRoad_potHoles.mp4 | 1.5 MB | 640x360 | 25.0 | 8.08s |

## 7. Dataset Limitations & Potential Issues

- **Single-class dataset**: Only one object class detected. The model will only distinguish pothole vs. background.
- **Blurry images**: 1 image(s) flagged. Manual review recommended.
- **Out-of-bounds boxes**: 1 bounding box(es) extend beyond image dimensions.
- **Invalid bounding boxes**: 1 box(es) have invalid geometry (zero/negative dimensions).

## 8. Recommendations for Checkpoint 2

1. **Resolve duplicates**: Decide which duplicates (exact and near-duplicate) to keep/remove before train/val/test splitting.
2. **Review flagged images**: Manually inspect blurry, dark, and overexposed images to decide inclusion.
3. **Fix annotation issues**: Address empty annotations, invalid bounding boxes, and out-of-bounds boxes.
4. **Convert annotations**: Pascal VOC XML will need to be converted to YOLO format for Ultralytics training.
5. **Verify class labels**: Confirm all class names are correct and consistent.
6. **Plan augmentation**: Given the dataset size, plan data augmentation strategy.
7. **Ensure no data leakage**: Duplicates/near-duplicates must be in the same split.
