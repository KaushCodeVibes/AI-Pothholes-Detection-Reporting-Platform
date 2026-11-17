"""
Phase 1 — Checkpoint 1: Dataset Audit Script
==============================================
READ-ONLY. Does NOT modify, move, rename, or delete any original files.
Outputs: image_inventory.csv, annotation_audit.csv, duplicate_report.csv,
         image_quality_report.csv, video_audit_report.md, dataset_audit_report.md
"""
import os
import sys
import csv
import hashlib
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path
import traceback

import cv2
import numpy as np
from PIL import Image

# ── Paths ──────────────────────────────────────────────────────────────────
DATASET_ROOT = Path(r"D:\PothHole Detection\Dataset")
IMG_DIR = DATASET_ROOT / "images"
ANN_DIR = DATASET_ROOT / "annotations"
VID_DIR = DATASET_ROOT / "Videos"
OUT_DIR = Path(r"D:\PothHole Detection\docs\phase-1")
OUT_DIR.mkdir(parents=True, exist_ok=True)

# ── Helpers ────────────────────────────────────────────────────────────────
def sha256_file(filepath: Path) -> str:
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()


def phash(img_gray: np.ndarray, hash_size: int = 8, highfreq_factor: int = 4) -> int:
    """Compute perceptual hash (DCT-based) returning a 64-bit int."""
    img_size = hash_size * highfreq_factor
    resized = cv2.resize(img_gray, (img_size, img_size), interpolation=cv2.INTER_AREA)
    resized = np.float32(resized)
    dct_result = cv2.dct(resized)
    dctlowfreq = dct_result[:hash_size, :hash_size]
    med = np.median(dctlowfreq)
    diff = dctlowfreq > med
    bits = 0
    for b in diff.flatten():
        bits = (bits << 1) | int(b)
    return bits


def hamming_distance(a: int, b: int) -> int:
    return bin(a ^ b).count("1")


def format_bytes(size: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024:
            return f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} TB"


# ══════════════════════════════════════════════════════════════════════════
#  TASK A: IMAGE INVENTORY
# ══════════════════════════════════════════════════════════════════════════
print("=" * 60)
print("TASK A: Image Inventory")
print("=" * 60)

image_files = sorted(IMG_DIR.glob("*"))
image_records = []          # rows for CSV
corrupted_images = []
format_counter = Counter()
widths, heights, sizes = [], [], []

for img_path in image_files:
    ext = img_path.suffix.lower()
    fsize = img_path.stat().st_size
    record = {
        "filename": img_path.name,
        "format": ext,
        "file_size_bytes": fsize,
        "width": None,
        "height": None,
        "channels": None,
        "readable": False,
        "error": "",
    }
    try:
        pil_img = Image.open(img_path)
        pil_img.verify()  # check for corruption
        # Reopen after verify (verify closes the file handle)
        pil_img = Image.open(img_path)
        w, h = pil_img.size
        mode = pil_img.mode
        channels = len(pil_img.getbands())
        record["width"] = w
        record["height"] = h
        record["channels"] = channels
        record["readable"] = True
        format_counter[ext] += 1
        widths.append(w)
        heights.append(h)
        sizes.append(fsize)
    except Exception as e:
        record["error"] = str(e)
        corrupted_images.append(img_path.name)

    image_records.append(record)

# Write CSV
csv_path = OUT_DIR / "image_inventory.csv"
with open(csv_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=image_records[0].keys())
    writer.writeheader()
    writer.writerows(image_records)

readable_count = sum(1 for r in image_records if r["readable"])
print(f"  Total files scanned : {len(image_records)}")
print(f"  Readable images     : {readable_count}")
print(f"  Corrupted images    : {len(corrupted_images)}")
print(f"  Formats             : {dict(format_counter)}")
if widths:
    print(f"  Width  range        : {min(widths)} – {max(widths)}")
    print(f"  Height range        : {min(heights)} – {max(heights)}")
    print(f"  File size range     : {format_bytes(min(sizes))} – {format_bytes(max(sizes))}")
print(f"  Saved → {csv_path}")


# ══════════════════════════════════════════════════════════════════════════
#  TASK B: ANNOTATION AUDIT  (Pascal VOC XML)
# ══════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("TASK B: Annotation Audit (Pascal VOC XML)")
print("=" * 60)

ann_files = sorted(ANN_DIR.glob("*"))
# Build lookup of image dims keyed by stem
img_dims = {}
for r in image_records:
    stem = Path(r["filename"]).stem
    if r["readable"]:
        img_dims[stem] = (r["width"], r["height"])

ann_records = []
class_counter = Counter()
objects_per_image = []
total_boxes = 0
invalid_boxes = 0
oob_boxes = 0           # out-of-bounds
empty_anns = 0
parse_errors = 0
missing_images = []      # annotations with no matching image
missing_anns = []        # images with no matching annotation

ann_stems = set()

for ann_path in ann_files:
    ann_stems.add(ann_path.stem)
    record = {
        "filename": ann_path.name,
        "format": ann_path.suffix.lower(),
        "file_size_bytes": ann_path.stat().st_size,
        "num_objects": 0,
        "classes_found": "",
        "has_matching_image": ann_path.stem in img_dims,
        "is_empty": False,
        "parse_error": "",
        "invalid_boxes": 0,
        "oob_boxes": 0,
    }

    if ann_path.stat().st_size == 0:
        record["is_empty"] = True
        empty_anns += 1
        ann_records.append(record)
        objects_per_image.append(0)
        continue

    try:
        tree = ET.parse(ann_path)
        root = tree.getroot()
        objects = root.findall("object")
        local_classes = []
        inv = 0
        oob = 0

        # Get image size from annotation if available
        size_el = root.find("size")
        ann_w, ann_h = None, None
        if size_el is not None:
            w_el = size_el.find("width")
            h_el = size_el.find("height")
            if w_el is not None and h_el is not None:
                try:
                    ann_w = int(w_el.text)
                    ann_h = int(h_el.text)
                except (ValueError, TypeError):
                    pass

        # Prefer actual image dims; fall back to annotation-declared dims
        actual_w, actual_h = img_dims.get(ann_path.stem, (ann_w, ann_h))

        for obj in objects:
            cls_name = obj.find("name")
            cls_text = cls_name.text.strip() if cls_name is not None and cls_name.text else "UNKNOWN"
            local_classes.append(cls_text)
            class_counter[cls_text] += 1

            bndbox = obj.find("bndbox")
            if bndbox is None:
                inv += 1
                continue
            try:
                xmin = float(bndbox.find("xmin").text)
                ymin = float(bndbox.find("ymin").text)
                xmax = float(bndbox.find("xmax").text)
                ymax = float(bndbox.find("ymax").text)
            except (AttributeError, ValueError, TypeError):
                inv += 1
                continue

            # Invalid geometry check
            if xmax <= xmin or ymax <= ymin:
                inv += 1
            # Out-of-bounds check
            if actual_w is not None and actual_h is not None:
                if xmin < 0 or ymin < 0 or xmax > actual_w or ymax > actual_h:
                    oob += 1

            total_boxes += 1

        record["num_objects"] = len(objects)
        record["classes_found"] = "|".join(sorted(set(local_classes)))
        record["invalid_boxes"] = inv
        record["oob_boxes"] = oob
        invalid_boxes += inv
        oob_boxes += oob
        objects_per_image.append(len(objects))

    except ET.ParseError as e:
        record["parse_error"] = str(e)
        parse_errors += 1
        objects_per_image.append(0)
    except Exception as e:
        record["parse_error"] = str(e)
        parse_errors += 1
        objects_per_image.append(0)

    if not record["has_matching_image"]:
        missing_images.append(ann_path.stem)

    ann_records.append(record)

# Find images missing annotations
img_stems = set(Path(r["filename"]).stem for r in image_records)
for stem in img_stems:
    if stem not in ann_stems:
        missing_anns.append(stem)

# Write CSV
csv_path = OUT_DIR / "annotation_audit.csv"
with open(csv_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=ann_records[0].keys())
    writer.writeheader()
    writer.writerows(ann_records)

print(f"  Total annotation files  : {len(ann_records)}")
print(f"  Annotation format       : Pascal VOC XML")
print(f"  Empty annotations       : {empty_anns}")
print(f"  Parse errors            : {parse_errors}")
print(f"  Total bounding boxes    : {total_boxes}")
print(f"  Invalid boxes (geom.)   : {invalid_boxes}")
print(f"  Out-of-bounds boxes     : {oob_boxes}")
print(f"  Images missing annot.   : {len(missing_anns)}")
print(f"  Annots missing image    : {len(missing_images)}")
print(f"  Class distribution      : {dict(class_counter)}")
if objects_per_image:
    arr = np.array(objects_per_image)
    print(f"  Objects/image  min={arr.min()}  max={arr.max()}  mean={arr.mean():.2f}  median={np.median(arr):.1f}")
print(f"  Saved → {csv_path}")


# ══════════════════════════════════════════════════════════════════════════
#  TASK C: DUPLICATE DETECTION
# ══════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("TASK C: Duplicate Detection")
print("=" * 60)

hash_map = defaultdict(list)      # sha256 -> [filenames]
phash_list = []                    # [(filename, phash_int)]

for img_path in image_files:
    try:
        sha = sha256_file(img_path)
        hash_map[sha].append(img_path.name)

        gray = cv2.imread(str(img_path), cv2.IMREAD_GRAYSCALE)
        if gray is not None:
            ph = phash(gray)
            phash_list.append((img_path.name, ph))
    except Exception:
        pass

# Exact duplicates
exact_groups = {k: v for k, v in hash_map.items() if len(v) > 1}

# Perceptual near-duplicates (hamming distance <= 4)
PHASH_THRESHOLD = 4
near_dup_groups = []
visited = set()
for i in range(len(phash_list)):
    if i in visited:
        continue
    group = [phash_list[i][0]]
    for j in range(i + 1, len(phash_list)):
        if j in visited:
            continue
        if hamming_distance(phash_list[i][1], phash_list[j][1]) <= PHASH_THRESHOLD:
            group.append(phash_list[j][0])
            visited.add(j)
    if len(group) > 1:
        near_dup_groups.append(group)
        visited.add(i)

# Write CSV
csv_path = OUT_DIR / "duplicate_report.csv"
with open(csv_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["group_id", "type", "filename", "sha256_or_hamming_dist"])
    gid = 0
    for sha, names in exact_groups.items():
        gid += 1
        for name in names:
            writer.writerow([gid, "exact", name, sha[:16]])
    for group in near_dup_groups:
        gid += 1
        for name in group:
            writer.writerow([gid, "perceptual", name, f"hamming<={PHASH_THRESHOLD}"])

total_exact = sum(len(v) for v in exact_groups.values())
print(f"  Exact duplicate groups  : {len(exact_groups)}  ({total_exact} files involved)")
print(f"  Perceptual dup groups   : {len(near_dup_groups)}")
if exact_groups:
    print(f"    Exact groups detail:")
    for sha, names in exact_groups.items():
        print(f"      {names}")
if near_dup_groups:
    print(f"    Perceptual groups (first 10):")
    for g in near_dup_groups[:10]:
        print(f"      {g}")
print(f"  Saved → {csv_path}")


# ══════════════════════════════════════════════════════════════════════════
#  TASK D: IMAGE QUALITY ANALYSIS
# ══════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("TASK D: Image Quality Analysis")
print("=" * 60)

BLUR_THRESHOLD = 100.0
DARK_THRESHOLD = 50.0
BRIGHT_THRESHOLD = 200.0
LOW_CONTRAST_THRESHOLD = 30.0

quality_records = []
blur_flagged = []
dark_flagged = []
bright_flagged = []
low_contrast_flagged = []
unusual_aspect = []

for img_path in image_files:
    rec = {
        "filename": img_path.name,
        "width": None, "height": None, "aspect_ratio": None,
        "laplacian_var": None,
        "mean_brightness": None,
        "std_contrast": None,
        "flag_blurry": False,
        "flag_dark": False,
        "flag_bright": False,
        "flag_low_contrast": False,
        "flag_unusual_aspect": False,
    }
    try:
        img = cv2.imread(str(img_path))
        if img is None:
            rec["laplacian_var"] = -1
            quality_records.append(rec)
            continue

        h, w = img.shape[:2]
        rec["width"] = w
        rec["height"] = h
        ar = round(w / h, 3) if h > 0 else 0
        rec["aspect_ratio"] = ar

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        lap_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        mean_b = float(np.mean(gray))
        std_c = float(np.std(gray))

        rec["laplacian_var"] = round(lap_var, 2)
        rec["mean_brightness"] = round(mean_b, 2)
        rec["std_contrast"] = round(std_c, 2)

        if lap_var < BLUR_THRESHOLD:
            rec["flag_blurry"] = True
            blur_flagged.append(img_path.name)
        if mean_b < DARK_THRESHOLD:
            rec["flag_dark"] = True
            dark_flagged.append(img_path.name)
        if mean_b > BRIGHT_THRESHOLD:
            rec["flag_bright"] = True
            bright_flagged.append(img_path.name)
        if std_c < LOW_CONTRAST_THRESHOLD:
            rec["flag_low_contrast"] = True
            low_contrast_flagged.append(img_path.name)
        # Unusual aspect: not between 0.5 and 2.0 (typical landscape/portrait range)
        if ar < 0.5 or ar > 2.5:
            rec["flag_unusual_aspect"] = True
            unusual_aspect.append(img_path.name)

    except Exception as e:
        rec["laplacian_var"] = -1
    quality_records.append(rec)

csv_path = OUT_DIR / "image_quality_report.csv"
with open(csv_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=quality_records[0].keys())
    writer.writeheader()
    writer.writerows(quality_records)

print(f"  Images analyzed         : {len(quality_records)}")
print(f"  Flagged blurry          : {len(blur_flagged)}  (Laplacian var < {BLUR_THRESHOLD})")
print(f"  Flagged dark            : {len(dark_flagged)}  (mean brightness < {DARK_THRESHOLD})")
print(f"  Flagged bright/overexp. : {len(bright_flagged)}  (mean brightness > {BRIGHT_THRESHOLD})")
print(f"  Flagged low contrast    : {len(low_contrast_flagged)}  (std < {LOW_CONTRAST_THRESHOLD})")
print(f"  Unusual aspect ratio    : {len(unusual_aspect)}")
print(f"  Saved → {csv_path}")


# ══════════════════════════════════════════════════════════════════════════
#  TASK E: VIDEO INSPECTION
# ══════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("TASK E: Video Inspection")
print("=" * 60)

video_files = sorted(VID_DIR.glob("*"))
video_records = []

for vid_path in video_files:
    fsize = vid_path.stat().st_size
    rec = {
        "filename": vid_path.name,
        "file_size_bytes": fsize,
        "file_size_human": format_bytes(fsize),
        "duration_sec": None,
        "resolution": None,
        "fps": None,
        "total_frames": None,
        "decodable": False,
        "error": "",
    }
    try:
        cap = cv2.VideoCapture(str(vid_path))
        if not cap.isOpened():
            rec["error"] = "Cannot open video"
            video_records.append(rec)
            continue

        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps if fps > 0 else 0

        # Try reading one frame to confirm decodability
        ret, frame = cap.read()
        cap.release()

        rec["resolution"] = f"{w}x{h}"
        rec["fps"] = round(fps, 2)
        rec["total_frames"] = frame_count
        rec["duration_sec"] = round(duration, 2)
        rec["decodable"] = ret

    except Exception as e:
        rec["error"] = str(e)

    video_records.append(rec)
    print(f"  {rec['filename']}: {rec['resolution']} @ {rec['fps']}fps, "
          f"{rec['total_frames']} frames, {rec['duration_sec']}s, "
          f"size={rec['file_size_human']}, decodable={rec['decodable']}")

# Video audit markdown
vid_md_path = OUT_DIR / "video_audit_report.md"
with open(vid_md_path, "w", encoding="utf-8") as f:
    f.write("# Video Audit Report\n\n")
    f.write(f"**Videos Directory**: `{VID_DIR}`\n\n")
    f.write(f"**Total Videos Found**: {len(video_records)}\n\n")
    f.write("| Filename | Size | Resolution | FPS | Frames | Duration (s) | Decodable |\n")
    f.write("|----------|------|------------|-----|--------|-------------|-----------|\n")
    for rec in video_records:
        f.write(f"| {rec['filename']} | {rec['file_size_human']} | "
                f"{rec['resolution']} | {rec['fps']} | {rec['total_frames']} | "
                f"{rec['duration_sec']} | {'Yes' if rec['decodable'] else 'No'} |\n")
    f.write("\n### Notes\n")
    errors = [r for r in video_records if r["error"]]
    if errors:
        for r in errors:
            f.write(f"- **{r['filename']}**: {r['error']}\n")
    else:
        f.write("- All videos opened and decoded successfully.\n")

print(f"  Saved → {vid_md_path}")


# ══════════════════════════════════════════════════════════════════════════
#  TASK F: DATASET AUDIT REPORT (master summary)
# ══════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("TASK F: Generating Master Audit Report")
print("=" * 60)

# Compute bounding-box size distribution from annotations
bbox_widths = []
bbox_heights = []
bbox_areas_norm = []   # normalised to image area

for ann_path in sorted(ANN_DIR.glob("*.xml")):
    try:
        tree = ET.parse(ann_path)
        root = tree.getroot()
        size_el = root.find("size")
        img_w, img_h = None, None
        if size_el is not None:
            try:
                img_w = int(size_el.find("width").text)
                img_h = int(size_el.find("height").text)
            except:
                pass
        for obj in root.findall("object"):
            bb = obj.find("bndbox")
            if bb is None:
                continue
            try:
                xmin = float(bb.find("xmin").text)
                ymin = float(bb.find("ymin").text)
                xmax = float(bb.find("xmax").text)
                ymax = float(bb.find("ymax").text)
                bw = xmax - xmin
                bh = ymax - ymin
                if bw > 0 and bh > 0:
                    bbox_widths.append(bw)
                    bbox_heights.append(bh)
                    if img_w and img_h and img_w > 0 and img_h > 0:
                        bbox_areas_norm.append((bw * bh) / (img_w * img_h))
            except:
                pass
    except:
        pass

bbox_w_arr = np.array(bbox_widths) if bbox_widths else np.array([0])
bbox_h_arr = np.array(bbox_heights) if bbox_heights else np.array([0])
bbox_a_arr = np.array(bbox_areas_norm) if bbox_areas_norm else np.array([0])

report_path = OUT_DIR / "dataset_audit_report.md"
with open(report_path, "w", encoding="utf-8") as f:
    f.write("# Dataset Audit Report — Phase 1, Checkpoint 1\n\n")
    f.write(f"**Generated**: Audit script run\n\n")
    f.write(f"**Dataset Root**: `{DATASET_ROOT}`\n\n")

    # ── Images ──
    f.write("## 1. Image Inventory\n\n")
    f.write(f"| Metric | Value |\n|--------|-------|\n")
    f.write(f"| Total image files | {len(image_records)} |\n")
    f.write(f"| Readable images | {readable_count} |\n")
    f.write(f"| Corrupted / unreadable | {len(corrupted_images)} |\n")
    f.write(f"| Format(s) | {', '.join(format_counter.keys())} |\n")
    if widths:
        f.write(f"| Width range | {min(widths)} – {max(widths)} px |\n")
        f.write(f"| Height range | {min(heights)} – {max(heights)} px |\n")
        unique_res = set(zip(widths, heights))
        f.write(f"| Unique resolutions | {len(unique_res)} |\n")
        f.write(f"| File size range | {format_bytes(min(sizes))} – {format_bytes(max(sizes))} |\n")
        f.write(f"| Median file size | {format_bytes(int(np.median(sizes)))} |\n")
    if corrupted_images:
        f.write(f"\n**Corrupted images**: {', '.join(corrupted_images)}\n")
    f.write(f"\nFull details: [`image_inventory.csv`](image_inventory.csv)\n\n")

    # ── Annotations ──
    f.write("## 2. Annotation Audit\n\n")
    f.write(f"| Metric | Value |\n|--------|-------|\n")
    f.write(f"| Annotation format | Pascal VOC XML |\n")
    f.write(f"| Total annotation files | {len(ann_records)} |\n")
    f.write(f"| Empty annotations | {empty_anns} |\n")
    f.write(f"| Parse errors | {parse_errors} |\n")
    f.write(f"| Images without annotation | {len(missing_anns)} |\n")
    f.write(f"| Annotations without image | {len(missing_images)} |\n")
    f.write(f"| Total bounding boxes | {total_boxes} |\n")
    f.write(f"| Invalid boxes (geometry) | {invalid_boxes} |\n")
    f.write(f"| Out-of-bounds boxes | {oob_boxes} |\n")
    f.write(f"| Objects/image — min | {np.min(objects_per_image)} |\n")
    f.write(f"| Objects/image — max | {np.max(objects_per_image)} |\n")
    f.write(f"| Objects/image — mean | {np.mean(objects_per_image):.2f} |\n")
    f.write(f"| Objects/image — median | {np.median(objects_per_image):.1f} |\n")

    f.write(f"\n### Class Distribution\n\n")
    f.write(f"| Class | Count | Percentage |\n|-------|-------|------------|\n")
    total_obj = sum(class_counter.values())
    for cls, cnt in class_counter.most_common():
        pct = cnt / total_obj * 100 if total_obj > 0 else 0
        f.write(f"| {cls} | {cnt} | {pct:.1f}% |\n")

    if missing_anns:
        f.write(f"\n**Images missing annotations** ({len(missing_anns)}): {', '.join(sorted(missing_anns)[:20])}")
        if len(missing_anns) > 20:
            f.write(f" … and {len(missing_anns) - 20} more")
        f.write("\n")
    if missing_images:
        f.write(f"\n**Annotations missing images** ({len(missing_images)}): {', '.join(sorted(missing_images)[:20])}")
        if len(missing_images) > 20:
            f.write(f" … and {len(missing_images) - 20} more")
        f.write("\n")

    f.write(f"\nFull details: [`annotation_audit.csv`](annotation_audit.csv)\n\n")

    # ── Bbox size distribution ──
    f.write("## 3. Bounding Box Size Distribution\n\n")
    f.write(f"| Metric | Width (px) | Height (px) | Area (norm.) |\n")
    f.write(f"|--------|-----------|------------|-------------|\n")
    f.write(f"| Min | {bbox_w_arr.min():.1f} | {bbox_h_arr.min():.1f} | {bbox_a_arr.min():.4f} |\n")
    f.write(f"| Max | {bbox_w_arr.max():.1f} | {bbox_h_arr.max():.1f} | {bbox_a_arr.max():.4f} |\n")
    f.write(f"| Mean | {bbox_w_arr.mean():.1f} | {bbox_h_arr.mean():.1f} | {bbox_a_arr.mean():.4f} |\n")
    f.write(f"| Median | {np.median(bbox_w_arr):.1f} | {np.median(bbox_h_arr):.1f} | {np.median(bbox_a_arr):.4f} |\n")
    f.write(f"| Std Dev | {bbox_w_arr.std():.1f} | {bbox_h_arr.std():.1f} | {bbox_a_arr.std():.4f} |\n\n")

    # Size categories
    if bbox_areas_norm:
        small = sum(1 for a in bbox_areas_norm if a < 0.01)
        medium = sum(1 for a in bbox_areas_norm if 0.01 <= a < 0.05)
        large = sum(1 for a in bbox_areas_norm if a >= 0.05)
        f.write(f"**Size categories** (by normalized area):\n")
        f.write(f"- Small (< 1% of image): {small} ({small/len(bbox_areas_norm)*100:.1f}%)\n")
        f.write(f"- Medium (1–5% of image): {medium} ({medium/len(bbox_areas_norm)*100:.1f}%)\n")
        f.write(f"- Large (> 5% of image): {large} ({large/len(bbox_areas_norm)*100:.1f}%)\n\n")

    # ── Duplicates ──
    f.write("## 4. Duplicate Detection\n\n")
    f.write(f"| Metric | Value |\n|--------|-------|\n")
    f.write(f"| Exact duplicate groups | {len(exact_groups)} |\n")
    f.write(f"| Files in exact duplicates | {total_exact} |\n")
    f.write(f"| Perceptual near-dup groups | {len(near_dup_groups)} |\n")
    f.write(f"| pHash threshold | Hamming distance ≤ {PHASH_THRESHOLD} |\n")
    if exact_groups:
        f.write(f"\n**Exact duplicate groups**:\n")
        for sha, names in exact_groups.items():
            f.write(f"- `{'`, `'.join(names)}`\n")
    if near_dup_groups:
        f.write(f"\n**Perceptual near-duplicate groups** (showing up to 20):\n")
        for i, g in enumerate(near_dup_groups[:20], 1):
            f.write(f"- Group {i}: `{'`, `'.join(g)}`\n")
        if len(near_dup_groups) > 20:
            f.write(f"- … and {len(near_dup_groups) - 20} more groups\n")
    f.write(f"\nFull details: [`duplicate_report.csv`](duplicate_report.csv)\n\n")

    # ── Image Quality ──
    f.write("## 5. Image Quality Analysis\n\n")
    f.write(f"| Metric | Count | Threshold |\n|--------|-------|-----------|\n")
    f.write(f"| Blurry | {len(blur_flagged)} | Laplacian var < {BLUR_THRESHOLD} |\n")
    f.write(f"| Dark | {len(dark_flagged)} | Mean brightness < {DARK_THRESHOLD} |\n")
    f.write(f"| Overexposed | {len(bright_flagged)} | Mean brightness > {BRIGHT_THRESHOLD} |\n")
    f.write(f"| Low contrast | {len(low_contrast_flagged)} | Std dev < {LOW_CONTRAST_THRESHOLD} |\n")
    f.write(f"| Unusual aspect ratio | {len(unusual_aspect)} | AR < 0.5 or AR > 2.5 |\n")
    if blur_flagged:
        f.write(f"\n**Blurry images** (first 20): `{'`, `'.join(blur_flagged[:20])}`\n")
    if dark_flagged:
        f.write(f"\n**Dark images** (first 20): `{'`, `'.join(dark_flagged[:20])}`\n")
    if bright_flagged:
        f.write(f"\n**Bright/overexposed images** (first 20): `{'`, `'.join(bright_flagged[:20])}`\n")
    f.write(f"\nFull details: [`image_quality_report.csv`](image_quality_report.csv)\n\n")

    # ── Videos ──
    f.write("## 6. Video Metadata\n\n")
    f.write(f"See [`video_audit_report.md`](video_audit_report.md) for full details.\n\n")
    f.write(f"| Filename | Size | Resolution | FPS | Duration |\n")
    f.write(f"|----------|------|------------|-----|----------|\n")
    for rec in video_records:
        f.write(f"| {rec['filename']} | {rec['file_size_human']} | "
                f"{rec['resolution']} | {rec['fps']} | {rec['duration_sec']}s |\n")
    f.write("\n")

    # ── Limitations & Risks ──
    f.write("## 7. Dataset Limitations & Potential Issues\n\n")
    issues = []
    if len(class_counter) == 1:
        issues.append("- **Single-class dataset**: Only one object class detected. The model will only distinguish pothole vs. background.")
    if len(class_counter) > 1:
        vals = list(class_counter.values())
        if max(vals) / (min(vals) + 1) > 5:
            issues.append("- **Class imbalance**: Significant imbalance between classes detected.")
    if len(corrupted_images) > 0:
        issues.append(f"- **Corrupted images**: {len(corrupted_images)} image(s) could not be read.")
    if empty_anns > 0:
        issues.append(f"- **Empty annotations**: {empty_anns} annotation file(s) contain no objects (may be negative samples or errors).")
    if len(exact_groups) > 0:
        issues.append(f"- **Exact duplicates**: {len(exact_groups)} group(s) of identical images found. These should be resolved before splitting to avoid data leakage.")
    if len(near_dup_groups) > 0:
        issues.append(f"- **Near-duplicates**: {len(near_dup_groups)} group(s) of perceptually similar images. These risk data leakage if split across train/val/test.")
    if len(blur_flagged) > 0:
        issues.append(f"- **Blurry images**: {len(blur_flagged)} image(s) flagged. Manual review recommended.")
    if oob_boxes > 0:
        issues.append(f"- **Out-of-bounds boxes**: {oob_boxes} bounding box(es) extend beyond image dimensions.")
    if invalid_boxes > 0:
        issues.append(f"- **Invalid bounding boxes**: {invalid_boxes} box(es) have invalid geometry (zero/negative dimensions).")
    if len(missing_anns) > 0:
        issues.append(f"- **Missing annotations**: {len(missing_anns)} image(s) have no matching annotation file.")
    if len(missing_images) > 0:
        issues.append(f"- **Orphaned annotations**: {len(missing_images)} annotation(s) have no matching image file.")
    total_obj_count = sum(class_counter.values())
    if total_obj_count < 1000:
        issues.append(f"- **Limited dataset size**: Only {total_obj_count} total annotated objects across {len(image_records)} images. May benefit from augmentation.")

    if issues:
        for iss in issues:
            f.write(iss + "\n")
    else:
        f.write("- No critical issues identified.\n")

    f.write("\n## 8. Recommendations for Checkpoint 2\n\n")
    f.write("1. **Resolve duplicates**: Decide which duplicates (exact and near-duplicate) to keep/remove before train/val/test splitting.\n")
    f.write("2. **Review flagged images**: Manually inspect blurry, dark, and overexposed images to decide inclusion.\n")
    f.write("3. **Fix annotation issues**: Address empty annotations, invalid bounding boxes, and out-of-bounds boxes.\n")
    f.write("4. **Convert annotations**: Pascal VOC XML will need to be converted to YOLO format for Ultralytics training.\n")
    f.write("5. **Verify class labels**: Confirm all class names are correct and consistent.\n")
    f.write("6. **Plan augmentation**: Given the dataset size, plan data augmentation strategy.\n")
    f.write("7. **Ensure no data leakage**: Duplicates/near-duplicates must be in the same split.\n")

print(f"  Saved → {report_path}")
print("\n" + "=" * 60)
print("AUDIT COMPLETE — All outputs in docs/phase-1/")
print("=" * 60)
