"""
Dataset Reconstruction & Verification Utility
AI Pothole Detection & Government Escalation Platform

This script links or copies images into `dataset_yolo/images/{train,val,test}`
based on the deterministic `split_manifest.csv` generated in Phase 1 Checkpoint 3.
"""
import os
import shutil
import csv
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = PROJECT_ROOT / "docs" / "phase-1" / "checkpoint-3" / "split_manifest.csv"
DATASET_YOLO_DIR = PROJECT_ROOT / "dataset_yolo"

def reconstruct_dataset(source_img_dir: Path):
    """
    Populate dataset_yolo/images/{train,val,test} from source images.
    """
    if not MANIFEST_PATH.exists():
        raise FileNotFoundError(f"Split manifest not found at: {MANIFEST_PATH}")
    
    if not source_img_dir.exists():
        raise FileNotFoundError(f"Source images directory not found at: {source_img_dir}")
        
    print(f"Reading split manifest from: {MANIFEST_PATH}")
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        
    print(f"Total manifest entries: {len(rows)}")
    copied = 0
    missing = 0
    
    for r in rows:
        split = r["split"]
        img_name = r["image_filename"]
        src = source_img_dir / img_name
        dest = DATASET_YOLO_DIR / "images" / split / img_name
        dest.parent.mkdir(parents=True, exist_ok=True)
        
        if src.exists():
            shutil.copy2(src, dest)
            copied += 1
        else:
            print(f"Warning: Missing image {img_name} in source directory {source_img_dir}")
            missing += 1
            
    print(f"Dataset reconstruction complete: {copied} copied, {missing} missing.")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Reconstruct dataset_yolo image splits from raw/clean images.")
    parser.add_argument(
        "--source",
        type=Path,
        default=PROJECT_ROOT / "Dataset_Cleaned" / "images",
        help="Path to folder containing the 665 PNG images (default: Dataset_Cleaned/images)"
    )
    args = parser.parse_args()
    reconstruct_dataset(args.source)
