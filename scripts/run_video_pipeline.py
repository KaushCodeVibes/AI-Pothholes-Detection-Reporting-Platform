"""
CLI Runner for Video Frame Extraction & GPS Synchronization Pipeline
AI Pothole Detection & Government Escalation Platform — Phase 3

Usage:
  python scripts/run_video_pipeline.py --video Dataset/Videos/cityRoad_potHoles.mp4 --fps 1.0
  python scripts/run_video_pipeline.py --video Dataset/Videos --gps tests/fixtures/synthetic_track.gpx --start-time 2026-11-19T10:00:00Z --fps 1.0
"""
import sys
from pathlib import Path

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.pipeline.video_pipeline import main

if __name__ == "__main__":
    main()
