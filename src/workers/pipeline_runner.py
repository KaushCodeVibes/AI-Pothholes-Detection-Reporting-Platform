"""
Video Processing Pipeline Orchestrator & Worker Runner
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime, timezone
import json
import logging
from pathlib import Path
import tempfile
import time
from typing import Dict, Any, Optional

from src.database.config import get_session_factory
from src.database.models import JobStatus, ProcessingStage
from src.database.repository import PotholeRepository
from src.detection.detector import YOLODetectionAdapter, MockDetector, BaseDetector
from src.deduplication.spatial import SpatialDeduplicator
from src.gps.synchronizer import GPSSynchronizer
from src.gps.parsers import GPXGPSParser, CSVGPSParser
from src.storage.factory import get_storage
from src.tracking.tracker_pipeline import VideoTrackerPipeline
from src.video.extractor import VideoFrameExtractor, ExtractionConfig
from .config import worker_settings

logger = logging.getLogger(__name__)


def run_video_processing_pipeline(
    video_id: str,
    job_id: str,
    use_mock: bool = False,
    session_factory=None,
    parameters: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Execute end-to-end background video processing pipeline.
    
    Stages:
    1. Retrieval & Metadata Inspection
    2. Frame Extraction
    3. GPS Telemetry Synchronization
    4. YOLO Object Detection (or WAITING_FOR_MODEL if Phase 2 weights absent)
    5. ByteTrack Multi-Object Tracking
    6. Track-level Observation Synthesis
    7. Spatial Candidate Deduplication
    8. Transactional Database Persistence
    """
    factory = session_factory or get_session_factory()
    start_time = time.time()
    params = parameters or {}
    storage = get_storage()

    with factory() as session:
        repo = PotholeRepository(session)
        job = repo.get_job_by_id(job_id)
        if not job:
            raise ValueError(f"Job '{job_id}' not found.")

        video = repo.get_video_by_id(video_id)
        if not video:
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.FAILED,
                stage=ProcessingStage.ERROR,
                error_code="VIDEO_NOT_FOUND",
                error_msg=f"Video '{video_id}' not found in database.",
            )
            session.commit()
            return {"success": False, "error": "Video not found"}

        # Mark job as PROCESSING
        repo.update_job_status(
            job_id_str=job_id,
            status=JobStatus.PROCESSING,
            stage=ProcessingStage.METADATA_INSPECTION,
            progress=5.0,
        )
        session.commit()

        try:
            # Stage 1: Retrieve video from storage
            video_path = storage.get_local_path(video.file_path)
            temp_local_video = None

            if not video_path or not video_path.is_file():
                # Download stream to temporary local file for OpenCV processing
                temp_file = tempfile.NamedTemporaryFile(suffix=Path(video.file_name).suffix, delete=False)
                temp_local_video = Path(temp_file.name)
                stream = storage.get_object_stream(video.file_path)
                with open(temp_local_video, "wb") as f_out:
                    while True:
                        chunk = stream.read(64 * 1024)
                        if not chunk:
                            break
                        f_out.write(chunk)
                video_path = temp_local_video

            # Stage 2: Frame Extraction (25%)
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.PROCESSING,
                stage=ProcessingStage.FRAME_EXTRACTION,
                progress=20.0,
            )
            session.commit()

            sampling_interval = params.get("sampling_interval_sec", worker_settings.SAMPLING_INTERVAL_SEC)
            frames_base_dir = worker_settings.PROCESSED_DATA_DIR / "frames"
            frames_base_dir.mkdir(parents=True, exist_ok=True)

            extractor = VideoFrameExtractor()
            extraction_cfg = ExtractionConfig(
                sampling_interval_sec=sampling_interval,
                output_format="jpg",
            )
            _, extracted_frames = extractor.extract_frames(
                video_path=video_path,
                output_dir=frames_base_dir,
                config=extraction_cfg,
                video_id=video_id,
            )
            frames_output_dir = frames_base_dir / video_id

            # Stage 3: GPS Telemetry Synchronization (40%)
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.PROCESSING,
                stage=ProcessingStage.GPS_SYNCHRONIZATION,
                progress=35.0,
            )
            session.commit()

            gps_track_path = params.get("gps_track_path")
            synced_frame_records = []

            if gps_track_path and Path(gps_track_path).is_file():
                gps_path = Path(gps_track_path)
                if gps_path.suffix.lower() == ".gpx":
                    track_pts = GPXGPSParser.parse_file(gps_path)
                else:
                    track_pts = CSVGPSParser.parse_file(gps_path)

                synchronizer = GPSSynchronizer(track_points=track_pts)
                sync_res = synchronizer.synchronize_frames(
                    video_id=video_id,
                    frames=extracted_frames,
                    video_start_time=datetime.now(timezone.utc),
                )
                for f_obj in extracted_frames:
                    f_dict = f_obj.to_dict()
                    match_item = next((m for m in sync_res.matches if m.frame_id == f_obj.frame_id), None)
                    if match_item:
                        f_dict["gps_sync_status"] = match_item.status.value
                        f_dict["latitude"] = match_item.latitude
                        f_dict["longitude"] = match_item.longitude
                        f_dict["altitude_m"] = match_item.altitude_m
                        f_dict["speed_mps"] = match_item.speed_mps
                        f_dict["heading_deg"] = match_item.heading_deg
                        f_dict["gps_confidence_radius_m"] = match_item.confidence_radius_m
                    else:
                        f_dict["gps_sync_status"] = "NO_GPS_DATA"
                    synced_frame_records.append(f_dict)
            else:
                for f_obj in extracted_frames:
                    f_dict = f_obj.to_dict()
                    f_dict["gps_sync_status"] = "NO_GPS_DATA"
                    synced_frame_records.append(f_dict)

            # Save temporary frames metadata JSON for tracking pipeline
            frames_meta_file = frames_output_dir / f"{video_id}_frames.json"
            with open(frames_meta_file, "w", encoding="utf-8") as f_json:
                json.dump(synced_frame_records, f_json, indent=2)

            # Stage 4: YOLO Object Detection (55%)
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.PROCESSING,
                stage=ProcessingStage.YOLO_INFERENCE,
                progress=50.0,
            )
            session.commit()

            weights_path = worker_settings.YOLO_WEIGHTS_PATH
            has_real_weights = weights_path.is_file()

            if not use_mock:
                if not has_real_weights:
                    # Controlled state: WAITING_FOR_MODEL
                    duration = time.time() - start_time
                    repo.update_job_status(
                        job_id_str=job_id,
                        status=JobStatus.WAITING_FOR_MODEL,
                        stage=ProcessingStage.YOLO_INFERENCE,
                        progress=50.0,
                        error_code="MODEL_WEIGHTS_PENDING",
                        error_msg=(
                            f"Custom YOLO26s weights (best.pt) are pending from Phase 2 training (checked at {weights_path}). "
                            "Job is placed in WAITING_FOR_MODEL state until weights are provided."
                        ),
                        duration_sec=duration,
                    )
                    session.commit()
                    return {
                        "success": False,
                        "status": JobStatus.WAITING_FOR_MODEL.value,
                        "message": f"Model weights missing at {weights_path}. Job paused in WAITING_FOR_MODEL.",
                    }

                # Verify non-empty weights
                if weights_path.stat().st_size == 0:
                    duration = time.time() - start_time
                    repo.update_job_status(
                        job_id_str=job_id,
                        status=JobStatus.FAILED,
                        stage=ProcessingStage.YOLO_INFERENCE,
                        progress=50.0,
                        error_code="MODEL_WEIGHTS_CORRUPT",
                        error_msg=f"Model weights file at {weights_path} is empty (0 bytes).",
                        duration_sec=duration,
                    )
                    session.commit()
                    return {
                        "success": False,
                        "status": JobStatus.FAILED.value,
                        "message": f"Model weights file at {weights_path} is empty.",
                    }

            detector: BaseDetector
            if use_mock:
                detector = MockDetector(
                    detection_rate=params.get("mock_detection_rate", 0.5),
                    potholes_per_detection=params.get("mock_potholes_per_detection", 1),
                )
                load_images = False
            else:
                detector = YOLODetectionAdapter(
                    weights_path=weights_path,
                    conf_threshold=worker_settings.YOLO_CONF_THRESHOLD,
                    iou_threshold=worker_settings.YOLO_IOU_THRESHOLD,
                    device=worker_settings.YOLO_DEVICE,
                )
                load_images = True

            # Stage 5: ByteTrack Multi-Object Tracking & Observation Synthesis (75%)
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.PROCESSING,
                stage=ProcessingStage.BYTE_TRACKING,
                progress=70.0,
            )
            session.commit()

            tracker_pipeline = VideoTrackerPipeline(base_output_dir=worker_settings.PROCESSED_DATA_DIR)
            tracking_output = tracker_pipeline.process_video_sequence(
                video_id=video_id,
                detector=detector,
                frames_metadata_path=frames_meta_file,
                load_images=load_images,
            )

            # Stage 6: Spatial Candidate Deduplication (85%)
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.PROCESSING,
                stage=ProcessingStage.SPATIAL_DEDUPLICATION,
                progress=85.0,
            )
            session.commit()

            observations = tracking_output["observations"]
            deduplicator = SpatialDeduplicator(max_distance_meters=20.0)
            candidate_groups, unique_obs, unmatchable_obs = deduplicator.cluster_observations(observations)

            # Stage 7: Database Persistence (95%)
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.PROCESSING,
                stage=ProcessingStage.PERSISTENCE,
                progress=95.0,
            )
            session.commit()

            # 1. Persist Frames & GPS
            frame_id_to_db_id = {}
            for rec in synced_frame_records:
                frame_entity = repo.create_or_update_frame(video.id, rec)
                frame_id_to_db_id[frame_entity.frame_id] = frame_entity.id

            # 2. Persist Detections
            for det in tracking_output["detections"]:
                f_db_id = frame_id_to_db_id.get(det.frame_id)
                if f_db_id:
                    repo.insert_detection(
                        video_db_id=video.id,
                        frame_db_id=f_db_id,
                        det_dict={
                            "frame_number": det.frame_number,
                            "timestamp_sec": det.timestamp_sec,
                            "bbox": list(det.bbox),
                            "confidence": det.confidence,
                            "class_id": det.class_id,
                            "class_name": det.class_name,
                        },
                    )

            # 3. Persist Tracks & Observations
            track_id_to_db_id = {}
            for obs in observations:
                obs_dict = obs.to_dict()
                track_entity = repo.create_or_update_track(video.id, obs_dict)
                track_id_to_db_id[obs.track_id] = track_entity.id

                obs_entity = repo.create_or_update_observation(
                    video_db_id=video.id,
                    track_db_id=track_entity.id,
                    obs_dict=obs_dict,
                )

            # 4. Persist Candidate Duplicate Groups
            for grp in candidate_groups:
                grp_dict = grp.to_dict()
                grp_entity = repo.create_or_update_duplicate_group(grp_dict)
                for obs_id_str in grp.observation_ids:
                    obs_rec = repo.get_observation_by_id(obs_id_str)
                    if obs_rec:
                        repo.add_observation_to_group(grp_entity.id, obs_rec.id)

            duration = time.time() - start_time
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.COMPLETED,
                stage=ProcessingStage.DONE,
                progress=100.0,
                duration_sec=duration,
            )
            session.commit()

            return {
                "success": True,
                "job_id": job_id,
                "video_id": video_id,
                "frames_count": len(extracted_frames),
                "detections_count": len(tracking_output["detections"]),
                "observations_count": len(observations),
                "duplicate_groups_count": len(candidate_groups),
                "duration_sec": round(duration, 2),
            }

        except Exception as e:
            logger.exception("Video processing pipeline failed for job %s: %s", job_id, e)
            duration = time.time() - start_time
            repo.update_job_status(
                job_id_str=job_id,
                status=JobStatus.FAILED,
                stage=ProcessingStage.ERROR,
                error_code="PIPELINE_ERROR",
                error_msg=str(e),
                duration_sec=duration,
            )
            session.commit()
            return {"success": False, "error": str(e)}

        finally:
            if temp_local_video and temp_local_video.exists():
                try:
                    temp_local_video.unlink()
                except Exception:
                    pass
