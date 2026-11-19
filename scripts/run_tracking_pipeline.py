"""
CLI Runner for Object Tracking & Spatial Deduplication Pipeline
AI Pothole Detection & Government Escalation Platform — Phase 4

Usage:
  python scripts/run_tracking_pipeline.py --video-id cityRoad_potHoles --demo-mock
  python scripts/run_tracking_pipeline.py --all-videos --demo-mock --deduplicate
"""
import argparse
import json
import logging
from pathlib import Path
import sys

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.detection.detector import MockDetector, YOLODetectionAdapter
from src.detection.models import Detection
from src.tracking.tracker_pipeline import VideoTrackerPipeline
from src.tracking.models import TrackObservation
from src.deduplication.spatial import SpatialDeduplicator

logger = logging.getLogger(__name__)


def create_mock_pothole_detections_for_video(video_id: str, frames_json_path: Path) -> MockDetector:
    """
    Generate synthetic test pothole detections along the video trajectory
    to verify tracking and spatial clustering.
    """
    with open(frames_json_path, "r", encoding="utf-8") as f:
        frames = json.load(f)

    detections_by_frame = {}

    # Simulate two potholes appearing in sequence
    # Pothole 1: visible in first 5 sampled frames
    # Pothole 2: visible in frames 8 to 12
    for i, frame in enumerate(frames):
        fid = frame["frame_id"]
        fnum = frame["frame_number"]
        ts = frame["elapsed_time_sec"]
        dets = []

        if 0 <= i <= 4:
            # Pothole 1 moving down the screen (approaching camera)
            dets.append(
                Detection(
                    frame_id=fid,
                    video_id=video_id,
                    frame_number=fnum,
                    timestamp_sec=ts,
                    bbox=(200.0 + i * 5, 150.0 + i * 20, 280.0 + i * 10, 200.0 + i * 25),
                    confidence=0.85 - i * 0.05,
                    class_id=0,
                    class_name="pothole",
                )
            )

        if 8 <= i <= 12:
            # Pothole 2 on right side of road
            dets.append(
                Detection(
                    frame_id=fid,
                    video_id=video_id,
                    frame_number=fnum,
                    timestamp_sec=ts,
                    bbox=(400.0 + (i - 8) * 8, 160.0 + (i - 8) * 18, 480.0 + (i - 8) * 12, 210.0 + (i - 8) * 22),
                    confidence=0.90 - (i - 8) * 0.04,
                    class_id=0,
                    class_name="pothole",
                )
            )

        detections_by_frame[fid] = dets

    return MockDetector(detections_by_frame)


def main():
    parser = argparse.ArgumentParser(description="Phase 4 Tracking & Spatial Deduplication Pipeline")
    parser.add_argument("--video-id", type=str, default=None, help="Specific video_id to process")
    parser.add_argument("--all-videos", action="store_true", help="Process all videos with Phase 3 metadata")
    parser.add_argument("--demo-mock", action="store_true", help="Use deterministic mock detector for verification")
    parser.add_argument("--weights", type=Path, default=None, help="Path to custom YOLO best.pt weights")
    parser.add_argument("--deduplicate", action="store_true", help="Run spatial deduplication across observations")
    parser.add_argument("--spatial-thresh", type=float, default=20.0, help="Spatial matching threshold in meters")
    parser.add_argument("--output-dir", type=Path, default=Path("data/processed"), help="Output directory")

    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    metadata_dir = args.output_dir / "metadata"
    if not metadata_dir.is_dir():
        print(f"Error: metadata directory {metadata_dir} not found. Run Phase 3 pipeline first.", file=sys.stderr)
        sys.exit(1)

    target_video_meta = []
    if args.video_id:
        target_path = metadata_dir / f"{args.video_id}_frames.json"
        if target_path.is_file():
            target_video_meta.append((args.video_id, target_path))
        else:
            print(f"Error: Frame metadata for video '{args.video_id}' not found.", file=sys.stderr)
            sys.exit(1)
    elif args.all_videos:
        for p in metadata_dir.glob("*_frames.json"):
            vid = p.stem.replace("_frames", "")
            target_video_meta.append((vid, p))
    else:
        print("Please specify --video-id <id> or --all-videos.", file=sys.stderr)
        sys.exit(1)

    pipeline = VideoTrackerPipeline(base_output_dir=args.output_dir)
    all_observations: list[TrackObservation] = []

    print(f"Starting tracking pipeline for {len(target_video_meta)} video(s)...")

    for vid, meta_path in target_video_meta:
        if args.demo_mock:
            detector = create_mock_pothole_detections_for_video(vid, meta_path)
            load_imgs = False
        else:
            if not args.weights:
                print(
                    "Error: Custom YOLO weights not specified and --demo-mock not set. "
                    "Phase 2 custom training is ongoing on the college workstation.",
                    file=sys.stderr
                )
                sys.exit(1)
            detector = YOLODetectionAdapter(weights_path=args.weights)
            load_imgs = True

        res = pipeline.process_video_sequence(
            video_id=vid,
            detector=detector,
            frames_metadata_path=meta_path,
            load_images=load_imgs,
        )
        print(f"Video '{vid}': {res['total_detections']} detections -> {res['total_observations']} track observations.")

        # Load observations for deduplication
        obs_json = Path(res["artifacts"]["observations_json"])
        if obs_json.is_file():
            with open(obs_json, "r", encoding="utf-8") as f:
                raw_obs = json.load(f)
                for o in raw_obs:
                    # Construct TrackObservation dataclass
                    all_observations.append(
                        TrackObservation(
                            observation_id=o["observation_id"],
                            video_id=o["video_id"],
                            track_id=o["track_id"],
                            global_track_id=o["global_track_id"],
                            first_frame_number=o["first_frame_number"],
                            last_frame_number=o["last_frame_number"],
                            first_frame_id=o["first_frame_id"],
                            last_frame_id=o["last_frame_id"],
                            detection_count=o["detection_count"],
                            first_timestamp_sec=o["first_timestamp_sec"],
                            last_timestamp_sec=o["last_timestamp_sec"],
                            duration_sec=o["duration_sec"],
                            avg_confidence=o["avg_confidence"],
                            max_confidence=o["max_confidence"],
                            best_frame_id=o["best_frame_id"],
                            best_bbox=tuple(o["best_bbox"]),
                            bbox_history=o["bbox_history"],
                            gps_sync_statuses=o["gps_sync_statuses"],
                            representative_latitude=o["representative_latitude"],
                            representative_longitude=o["representative_longitude"],
                            representative_altitude_m=o["representative_altitude_m"],
                            provisional_confidence_radius_m=o["provisional_confidence_radius_m"],
                            vehicle_gps_observations=o["vehicle_gps_observations"],
                            notes=o["notes"],
                        )
                    )

    if args.deduplicate and all_observations:
        print("\nExecuting Spatial Deduplication...")
        deduplicator = SpatialDeduplicator(max_distance_meters=args.spatial_thresh)
        groups, uniques, unmatchables = deduplicator.cluster_observations(all_observations)
        dedup_dir = args.output_dir / "deduplication"
        dedup_summary = deduplicator.export_deduplication_results(groups, uniques, unmatchables, dedup_dir)

        print(f"Spatial Deduplication Summary:")
        print(f"  Total Observations Preserved: {dedup_summary['statistics']['total_observations_preserved']}")
        print(f"  GPS-Matchable Observations: {dedup_summary['statistics']['gps_matchable_observations_count']}")
        print(f"  Insufficient GPS Observations: {dedup_summary['statistics']['insufficient_gps_observations_count']}")
        print(f"  Candidate Duplicate Groups: {dedup_summary['statistics']['candidate_duplicate_groups_count']}")
        print(f"  Artifacts saved in: {dedup_dir}")


if __name__ == "__main__":
    main()
