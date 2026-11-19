"""
Video Tracking Pipeline Orchestrator
AI Pothole Detection & Government Escalation Platform — Phase 4

Coordinates:
1. Sequential frame ingestion from Phase 3.
2. Object detection via BaseDetector (YOLODetectionAdapter or MockDetector).
3. ByteTrack multi-object tracking.
4. Track-level observation synthesis and GPS correlation.
5. Export of structured detection, track, and observation records (JSON & CSV).
"""
from pathlib import Path
from typing import List, Dict, Any, Optional
import csv
import json
import logging
import cv2

from ..detection.detector import BaseDetector
from ..detection.models import Detection
from .models import TrackedDetection, TrackObservation
from .byte_tracker import ByteTracker
from .observation_generator import TrackObservationGenerator

logger = logging.getLogger(__name__)


class VideoTrackerPipeline:
    """
    Orchestrates detection and tracking over a single video's extracted frame sequence.
    """

    def __init__(
        self,
        base_output_dir: Path = Path("data/processed"),
        tracker_config: Optional[Dict[str, Any]] = None,
    ):
        self.base_output_dir = Path(base_output_dir)
        self.detections_dir = self.base_output_dir / "detections"
        self.tracks_dir = self.base_output_dir / "tracks"

        self.detections_dir.mkdir(parents=True, exist_ok=True)
        self.tracks_dir.mkdir(parents=True, exist_ok=True)

        t_cfg = tracker_config or {}
        self.tracker = ByteTracker(
            high_thresh=t_cfg.get("high_thresh", 0.4),
            low_thresh=t_cfg.get("low_thresh", 0.1),
            match_thresh_high=t_cfg.get("match_thresh_high", 0.3),
            match_thresh_low=t_cfg.get("match_thresh_low", 0.2),
            max_time_lost=t_cfg.get("max_time_lost", 30),
            min_hits=t_cfg.get("min_hits", 1),
        )

    def process_video_sequence(
        self,
        video_id: str,
        detector: BaseDetector,
        frames_metadata_path: Path,
        load_images: bool = False,
    ) -> Dict[str, Any]:
        """
        Process extracted frames for a video.
        
        Args:
            video_id: Video identifier.
            detector: Detection model adapter.
            frames_metadata_path: Path to Phase 3 frames JSON metadata.
            load_images: If True, reads image files from disk for real YOLO inference;
                         if False (MockDetector), skips image loading for speed.
        """
        frames_path = Path(frames_metadata_path)
        if not frames_path.is_file():
            raise FileNotFoundError(f"Frame metadata not found: {frames_path}")

        with open(frames_path, "r", encoding="utf-8") as f:
            frame_records: List[Dict[str, Any]] = json.load(f)

        logger.info("Tracking video %s across %d frames", video_id, len(frame_records))

        # Reset tracker for new video
        self.tracker.reset()

        all_detections: List[Detection] = []
        all_tracked_detections: List[TrackedDetection] = []
        frame_meta_lookup: Dict[str, Dict[str, Any]] = {}

        for rec in frame_records:
            frame_id = rec["frame_id"]
            frame_num = rec["frame_number"]
            ts = rec["elapsed_time_sec"]
            file_path = rec["file_path"]
            frame_meta_lookup[frame_id] = rec

            img = None
            if load_images and Path(file_path).is_file():
                img = cv2.imread(file_path)

            # Detect
            dets = detector.detect_frame(
                frame_img=img,
                frame_id=frame_id,
                video_id=video_id,
                frame_number=frame_num,
                timestamp_sec=ts,
            )
            all_detections.extend(dets)

            # Track
            tracked = self.tracker.update(dets)
            all_tracked_detections.extend(tracked)

        # Generate track observations
        completed_tracks = self.tracker.get_all_completed_and_active_tracks()
        observations = TrackObservationGenerator.generate_observations(
            tracks=completed_tracks,
            frame_metadata_lookup=frame_meta_lookup,
        )

        # Save artifacts
        det_json = self.detections_dir / f"{video_id}_detections.json"
        det_csv = self.detections_dir / f"{video_id}_detections.csv"
        trk_json = self.tracks_dir / f"{video_id}_tracks.json"
        trk_csv = self.tracks_dir / f"{video_id}_tracks.csv"
        obs_json = self.tracks_dir / f"{video_id}_observations.json"
        obs_csv = self.tracks_dir / f"{video_id}_observations.csv"

        # Detections output
        with open(det_json, "w", encoding="utf-8") as f:
            json.dump([d.to_dict() for d in all_detections], f, indent=2)

        if all_detections:
            with open(det_csv, "w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=list(all_detections[0].to_dict().keys()))
                writer.writeheader()
                for d in all_detections:
                    writer.writerow(d.to_dict())

        # Tracks output
        with open(trk_json, "w", encoding="utf-8") as f:
            json.dump([t.to_dict() for t in all_tracked_detections], f, indent=2)

        if all_tracked_detections:
            with open(trk_csv, "w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=list(all_tracked_detections[0].to_dict().keys()))
                writer.writeheader()
                for t in all_tracked_detections:
                    writer.writerow(t.to_dict())

        # Observations output
        with open(obs_json, "w", encoding="utf-8") as f:
            json.dump([o.to_dict() for o in observations], f, indent=2)

        if observations:
            with open(obs_csv, "w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=list(observations[0].to_dict().keys()))
                writer.writeheader()
                for o in observations:
                    writer.writerow(o.to_dict())

        summary = {
            "video_id": video_id,
            "total_frames_processed": len(frame_records),
            "total_detections": len(all_detections),
            "total_tracked_detections": len(all_tracked_detections),
            "total_observations": len(observations),
            "detections": all_detections,
            "tracked_detections": all_tracked_detections,
            "observations": observations,
            "artifacts": {
                "detections_json": str(det_json),
                "detections_csv": str(det_csv),
                "tracks_json": str(trk_json),
                "tracks_csv": str(trk_csv),
                "observations_json": str(obs_json),
                "observations_csv": str(obs_csv),
            },
        }

        logger.info(
            "Video %s completed: %d detections, %d tracks, %d observations",
            video_id, len(all_detections), len(completed_tracks), len(observations)
        )
        return summary
