"""
Consolidated Video Processing and GPS Synchronization Pipeline
AI Pothole Detection & Government Escalation Platform — Phase 3

Orchestrates:
1. Video file verification and metadata extraction.
2. Resource-efficient sampled frame extraction (OpenCV).
3. GPS track loading (GPX or CSV) and temporal alignment.
4. Structured metadata generation (JSON and CSV).
5. Comprehensive video summary metrics and GPS synchronization audit.
"""
from dataclasses import dataclass, asdict
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, List, Dict, Any, Tuple
import argparse
import csv
import json
import logging
import sys

from ..gps.models import SyncStatus, GPSMatchingResult
from ..gps.parsers import load_gps_track, parse_iso_or_epoch_timestamp
from ..gps.synchronizer import GPSSynchronizer
from ..video.extractor import (
    ExtractionConfig,
    VideoMetadata,
    ExtractedFrame,
    VideoFrameExtractor,
)

logger = logging.getLogger(__name__)


@dataclass
class FrameMetadataRecord:
    """Consolidated record combining frame extraction and GPS synchronization."""
    video_id: str
    frame_id: str
    frame_number: int
    elapsed_time_sec: float
    absolute_timestamp: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    altitude_m: Optional[float]
    speed_mps: Optional[float]
    heading_deg: Optional[float]
    gps_sync_status: str
    gps_time_delta_sec: Optional[float]
    gps_confidence_radius_m: Optional[float]
    image_width: int
    image_height: int
    file_path: str
    file_size_bytes: int
    notes: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "video_id": self.video_id,
            "frame_id": self.frame_id,
            "frame_number": self.frame_number,
            "elapsed_time_sec": round(self.elapsed_time_sec, 4),
            "absolute_timestamp": self.absolute_timestamp,
            "latitude": round(self.latitude, 7) if self.latitude is not None else None,
            "longitude": round(self.longitude, 7) if self.longitude is not None else None,
            "altitude_m": round(self.altitude_m, 2) if self.altitude_m is not None else None,
            "speed_mps": round(self.speed_mps, 2) if self.speed_mps is not None else None,
            "heading_deg": round(self.heading_deg, 2) if self.heading_deg is not None else None,
            "gps_sync_status": self.gps_sync_status,
            "gps_time_delta_sec": round(self.gps_time_delta_sec, 4) if self.gps_time_delta_sec is not None else None,
            "gps_confidence_radius_m": round(self.gps_confidence_radius_m, 2) if self.gps_confidence_radius_m is not None else None,
            "image_width": self.image_width,
            "image_height": self.image_height,
            "file_path": self.file_path,
            "file_size_bytes": self.file_size_bytes,
            "notes": self.notes,
        }


class VideoProcessingPipeline:
    """
    Main pipeline orchestrator for Phase 3.
    """

    def __init__(self, base_output_dir: Path = Path("data/processed")):
        self.base_output_dir = Path(base_output_dir)
        self.frames_dir = self.base_output_dir / "frames"
        self.metadata_dir = self.base_output_dir / "metadata"
        self.gps_dir = self.base_output_dir / "gps"

        self.frames_dir.mkdir(parents=True, exist_ok=True)
        self.metadata_dir.mkdir(parents=True, exist_ok=True)
        self.gps_dir.mkdir(parents=True, exist_ok=True)

        self.extractor = VideoFrameExtractor()

    def process_video(
        self,
        video_path: Path,
        gps_path: Optional[Path] = None,
        video_start_time: Optional[datetime] = None,
        extraction_config: Optional[ExtractionConfig] = None,
    ) -> Dict[str, Any]:
        """
        Process a single video through frame extraction and GPS synchronization.
        """
        video_path = Path(video_path).resolve()
        cfg = extraction_config or ExtractionConfig()

        logger.info("Processing video: %s", video_path.name)

        # 1. Inspect and extract frames
        video_meta, extracted_frames = self.extractor.extract_frames(
            video_path=video_path,
            output_dir=self.frames_dir,
            config=cfg,
        )

        # 2. Setup GPS Synchronizer
        gps_points = []
        if gps_path is not None:
            gps_path = Path(gps_path).resolve()
            if gps_path.is_file():
                logger.info("Loading GPS track from: %s", gps_path.name)
                gps_points = load_gps_track(gps_path)
            else:
                logger.warning("Specified GPS track not found: %s", gps_path)

        synchronizer = GPSSynchronizer(
            gps_points=gps_points,
            video_start_time=video_start_time,
        )

        # 3. Synchronize frames and build metadata records
        records: List[FrameMetadataRecord] = []
        sync_stats = {
            SyncStatus.EXACT_MATCH.value: 0,
            SyncStatus.INTERPOLATED.value: 0,
            SyncStatus.TIME_OUT_OF_BOUNDS.value: 0,
            SyncStatus.UNRELIABLE_DELTA.value: 0,
            SyncStatus.NO_GPS_DATA.value: 0,
        }

        for frame in extracted_frames:
            gps_result: GPSMatchingResult = synchronizer.synchronize_frame(frame.elapsed_time_sec)
            sync_stats[gps_result.sync_status.value] += 1

            abs_ts = None
            if video_start_time is not None:
                abs_dt = video_start_time + timedelta(seconds=frame.elapsed_time_sec)
                abs_ts = abs_dt.isoformat()

            rec = FrameMetadataRecord(
                video_id=frame.video_id,
                frame_id=frame.frame_id,
                frame_number=frame.frame_number,
                elapsed_time_sec=frame.elapsed_time_sec,
                absolute_timestamp=abs_ts,
                latitude=gps_result.latitude,
                longitude=gps_result.longitude,
                altitude_m=gps_result.altitude_m,
                speed_mps=gps_result.speed_mps,
                heading_deg=gps_result.heading_deg,
                gps_sync_status=gps_result.sync_status.value,
                gps_time_delta_sec=gps_result.time_delta_sec,
                gps_confidence_radius_m=gps_result.confidence_radius_m,
                image_width=frame.image_width,
                image_height=frame.image_height,
                file_path=frame.file_path,
                file_size_bytes=frame.file_size_bytes,
                notes=gps_result.notes,
            )
            records.append(rec)

        # 4. Save metadata files
        json_meta_path = self.metadata_dir / f"{video_meta.video_id}_frames.json"
        csv_meta_path = self.metadata_dir / f"{video_meta.video_id}_frames.csv"
        summary_path = self.metadata_dir / f"{video_meta.video_id}_summary.json"

        # Write JSON
        with open(json_meta_path, "w", encoding="utf-8") as f:
            json.dump([r.to_dict() for r in records], f, indent=2)

        # Write CSV
        if records:
            with open(csv_meta_path, "w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=list(records[0].to_dict().keys()))
                writer.writeheader()
                for r in records:
                    writer.writerow(r.to_dict())

        # 5. Build summary
        has_coords = [r for r in records if r.latitude is not None and r.longitude is not None]
        bounds = None
        if has_coords:
            bounds = {
                "min_latitude": min(r.latitude for r in has_coords),
                "max_latitude": max(r.latitude for r in has_coords),
                "min_longitude": min(r.longitude for r in has_coords),
                "max_longitude": max(r.longitude for r in has_coords),
            }

        summary = {
            "pipeline_version": "1.0.0",
            "execution_timestamp": datetime.now(timezone.utc).isoformat(),
            "video_metadata": video_meta.to_dict(),
            "extraction_config": {
                "sampling_interval_sec": cfg.sampling_interval_sec,
                "sampling_step_frames": cfg.sampling_step_frames,
                "output_format": cfg.output_format,
                "jpeg_quality": cfg.jpeg_quality,
                "target_resolution": cfg.target_resolution,
            },
            "gps_configuration": {
                "gps_track_provided": bool(gps_path and gps_points),
                "gps_file": str(gps_path) if gps_path else None,
                "video_start_time": video_start_time.isoformat() if video_start_time else None,
                "total_gps_points_loaded": len(gps_points),
            },
            "results": {
                "total_video_frames": video_meta.total_frames,
                "extracted_frames_count": len(extracted_frames),
                "sync_status_breakdown": sync_stats,
                "synchronized_with_coordinates_count": len(has_coords),
                "geographical_bounds": bounds,
            },
            "output_artifacts": {
                "frames_directory": str(self.frames_dir / video_meta.video_id),
                "frames_metadata_json": str(json_meta_path),
                "frames_metadata_csv": str(csv_meta_path),
                "summary_json": str(summary_path),
            },
        }

        with open(summary_path, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)

        logger.info(
            "Video %s processed: %d frames extracted, %d synchronized with coordinates",
            video_meta.video_id, len(extracted_frames), len(has_coords)
        )
        return summary


def main():
    """Command-line entrypoint for video frame extraction and GPS sync."""
    parser = argparse.ArgumentParser(
        description="Phase 3 Video Frame Extraction & GPS Synchronization Pipeline"
    )
    parser.add_argument("--video", type=Path, required=True, help="Path to input video file or folder")
    parser.add_argument("--gps", type=Path, default=None, help="Optional path to GPS track (.gpx or .csv)")
    parser.add_argument("--start-time", type=str, default=None, help="Video start ISO timestamp (e.g. 2026-11-19T10:00:00Z)")
    parser.add_argument("--fps", type=float, default=1.0, help="Target extraction frames per second (default: 1.0)")
    parser.add_argument("--step", type=int, default=None, help="Sample every N frames (overrides --fps)")
    parser.add_argument("--format", type=str, default="jpg", choices=["jpg", "png"], help="Output image format")
    parser.add_argument("--quality", type=int, default=95, help="JPEG quality 1-100 (default: 95)")
    parser.add_argument("--output-dir", type=Path, default=Path("data/processed"), help="Output directory")

    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    start_time = None
    if args.start_time:
        start_time = parse_iso_or_epoch_timestamp(args.start_time)

    config = ExtractionConfig(
        sampling_interval_sec=(1.0 / args.fps) if args.fps > 0 else 1.0,
        sampling_step_frames=args.step,
        output_format=args.format,
        jpeg_quality=args.quality,
    )

    pipeline = VideoProcessingPipeline(base_output_dir=args.output_dir)

    target_videos = []
    if args.video.is_file():
        target_videos.append(args.video)
    elif args.video.is_dir():
        for ext in ("*.mp4", "*.avi", "*.mov", "*.mkv"):
            target_videos.extend(args.video.glob(ext))
    else:
        print(f"Error: video path {args.video} does not exist", file=sys.stderr)
        sys.exit(1)

    print(f"Found {len(target_videos)} video(s) to process.")
    for v in target_videos:
        res = pipeline.process_video(
            video_path=v,
            gps_path=args.gps,
            video_start_time=start_time,
            extraction_config=config,
        )
        print(f"Processed {v.name}: {res['results']['extracted_frames_count']} frames extracted.")


if __name__ == "__main__":
    main()
