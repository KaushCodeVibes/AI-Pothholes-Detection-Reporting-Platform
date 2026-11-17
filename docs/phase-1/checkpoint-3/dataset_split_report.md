# Dataset Split Report — Phase 1, Checkpoint 3

## 1. Split Configuration

- **Random Seed**: `SEED = 42` (Fixed & Reproducible)
- **Split Ratios**: 80% Train / 10% Validation / 10% Test
- **Split Level**: Image-level deterministic random partitioning

## 2. Quantitative Split Breakdown

| Split | Images | Image % | Bounding Boxes | Object % | Mean Objects / Image |
|---|---|---|---|---|---|
| **Train** | **532** | 80.00% | **1391** | 79.99% | 2.61 |
| **Val** | **66** | 9.92% | **187** | 10.75% | 2.83 |
| **Test** | **67** | 10.08% | **161** | 9.26% | 2.40 |
| **Total** | **665** | **100.00%** | **1,739** | **100.00%** | **2.62** |

## 3. Data Leakage Verification

- **Cross-Split Overlap**: 0 images appear in multiple splits (disjoint sets confirmed).
- **Duplicate Image Audit**: Checkpoint 1 audit verified 0 exact duplicates and 0 perceptual near-duplicates.
- **Temporal Sequence Audit**: Consecutive pair hash audit verified 0 continuous video extractions.
- **Full Split Manifest**: [`split_manifest.csv`](split_manifest.csv)
