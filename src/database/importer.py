"""
Idempotent Data Importer for Processed Phase 3 & Phase 4 Outputs
AI Pothole Detection & Government Escalation Platform — Phase 5

Imports:
- Video summaries -> `videos`
- Frame metadata -> `frames` & `frame_gps`
- Frame detections -> `detections`
- Tracklets -> `tracks`
- Observations -> `observations`
- Duplicate candidate clusters -> `candidate_duplicate_groups` & members
"""
from pathlib import Path
from typing import Dict, Any, List, Optional
import json
import logging
from sqlalchemy.orm import Session

from .repository import PotholeRepository

logger = logging.getLogger(__name__)


class PotholeDataImporter:
    """
    Idempotent batch importer for pipeline artifacts in data/processed/.
    """

    def __init__(self, session: Session, processed_dir: Path = Path("data/processed")):
        self.session = session
        self.processed_dir = Path(processed_dir)
        self.repo = PotholeRepository(session)

    def import_all(self) -> Dict[str, Any]:
        """
        Execute idempotent import across all available processed artifacts.
        Returns detailed import statistics.
        """
        stats = {
            "videos": {"imported": 0, "updated": 0, "failed": 0},
            "frames": {"imported": 0, "updated": 0, "failed": 0},
            "detections": {"imported": 0, "updated": 0, "failed": 0},
            "tracks": {"imported": 0, "updated": 0, "failed": 0},
            "observations": {"imported": 0, "updated": 0, "failed": 0},
            "duplicate_groups": {"imported": 0, "updated": 0, "failed": 0},
        }

        # 1. Import Video Summaries
        meta_dir = self.processed_dir / "metadata"
        if meta_dir.is_dir():
            for summary_path in meta_dir.glob("*_summary.json"):
                try:
                    with open(summary_path, "r", encoding="utf-8") as f:
                        summary_data = json.load(f)
                    v_meta = summary_data["video_metadata"]
                    existing = self.repo.get_video_by_id(v_meta["video_id"])
                    self.repo.create_or_update_video(v_meta)
                    if existing:
                        stats["videos"]["updated"] += 1
                    else:
                        stats["videos"]["imported"] += 1
                except Exception as ex:
                    logger.error("Failed to import video summary %s: %s", summary_path.name, ex)
                    stats["videos"]["failed"] += 1

        self.session.flush()

        # 2. Import Frames & GPS
        if meta_dir.is_dir():
            for frames_path in meta_dir.glob("*_frames.json"):
                try:
                    with open(frames_path, "r", encoding="utf-8") as f:
                        frame_list = json.load(f)
                    for frame_dict in frame_list:
                        vid_str = frame_dict["video_id"]
                        video = self.repo.get_video_by_id(vid_str)
                        if not video:
                            logger.warning("Skipping frame %s: Video %s not found in DB", frame_dict["frame_id"], vid_str)
                            stats["frames"]["failed"] += 1
                            continue

                        existing_f = self.repo.get_frame_by_id(frame_dict["frame_id"])
                        self.repo.create_or_update_frame(video.id, frame_dict)
                        if existing_f:
                            stats["frames"]["updated"] += 1
                        else:
                            stats["frames"]["imported"] += 1
                except Exception as ex:
                    logger.error("Failed to import frames file %s: %s", frames_path.name, ex)
                    stats["frames"]["failed"] += 1

        self.session.flush()

        # 3. Import Detections
        det_dir = self.processed_dir / "detections"
        if det_dir.is_dir():
            for det_path in det_dir.glob("*_detections.json"):
                try:
                    with open(det_path, "r", encoding="utf-8") as f:
                        det_list = json.load(f)
                    for det_dict in det_list:
                        frame = self.repo.get_frame_by_id(det_dict["frame_id"])
                        video = self.repo.get_video_by_id(det_dict["video_id"])
                        if not frame or not video:
                            stats["detections"]["failed"] += 1
                            continue

                        self.repo.insert_detection(video.id, frame.id, det_dict)
                        stats["detections"]["imported"] += 1
                except Exception as ex:
                    logger.error("Failed to import detections file %s: %s", det_path.name, ex)
                    stats["detections"]["failed"] += 1

        self.session.flush()

        # 4. Import Tracks & Observations
        trk_dir = self.processed_dir / "tracks"
        if trk_dir.is_dir():
            for obs_path in trk_dir.glob("*_observations.json"):
                try:
                    with open(obs_path, "r", encoding="utf-8") as f:
                        obs_list = json.load(f)
                    for obs_dict in obs_list:
                        vid_str = obs_dict["video_id"]
                        video = self.repo.get_video_by_id(vid_str)
                        if not video:
                            stats["tracks"]["failed"] += 1
                            stats["observations"]["failed"] += 1
                            continue

                        # Create or update Track
                        track_dict = {
                            "track_id": obs_dict["track_id"],
                            "global_track_id": obs_dict["global_track_id"],
                            "first_frame_number": obs_dict["first_frame_number"],
                            "last_frame_number": obs_dict["last_frame_number"],
                            "detection_count": obs_dict["detection_count"],
                            "duration_sec": obs_dict["duration_sec"],
                            "avg_confidence": obs_dict["avg_confidence"],
                            "max_confidence": obs_dict["max_confidence"],
                        }
                        existing_t = self.repo.get_track_by_global_id(obs_dict["global_track_id"])
                        track_obj = self.repo.create_or_update_track(video.id, track_dict)
                        if existing_t:
                            stats["tracks"]["updated"] += 1
                        else:
                            stats["tracks"]["imported"] += 1

                        # Create or update Observation
                        existing_o = self.repo.get_observation_by_id(obs_dict["observation_id"])
                        self.repo.create_or_update_observation(video.id, track_obj.id, obs_dict)
                        if existing_o:
                            stats["observations"]["updated"] += 1
                        else:
                            stats["observations"]["imported"] += 1
                except Exception as ex:
                    logger.error("Failed to import observations file %s: %s", obs_path.name, ex)
                    stats["tracks"]["failed"] += 1
                    stats["observations"]["failed"] += 1

        self.session.flush()

        self.session.flush()

        # 5. Import Deduplication Candidate Groups
        dedup_file = self.processed_dir / "deduplication" / "spatial_deduplication_report.json"
        if dedup_file.is_file():
            try:
                with open(dedup_file, "r", encoding="utf-8") as f:
                    dedup_report = json.load(f)
                groups = dedup_report.get("candidate_duplicate_groups", [])
                for g_dict in groups:
                    existing_g = self.repo.get_duplicate_group_by_id(g_dict["group_id"])
                    group_obj = self.repo.create_or_update_duplicate_group(g_dict)
                    if existing_g:
                        stats["duplicate_groups"]["updated"] += 1
                    else:
                        stats["duplicate_groups"]["imported"] += 1

                    # Link observation members
                    for obs_id in g_dict.get("observation_ids", []):
                        obs = self.repo.get_observation_by_id(obs_id)
                        if obs:
                            self.repo.add_observation_to_group(group_obj.id, obs.id)
            except Exception as ex:
                logger.error("Failed to import deduplication report: %s", ex)
                stats["duplicate_groups"]["failed"] += 1

        self.session.commit()
        return stats
