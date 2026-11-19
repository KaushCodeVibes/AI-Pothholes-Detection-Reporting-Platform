"""
Database Repository Layer
AI Pothole Detection & Government Escalation Platform — Phase 5

Provides transactional CRUD operations for:
- Videos & extracted frames
- GPS observations
- Bounding box detections
- Object tracks & track observations
- Candidate duplicate clusters
"""
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timezone, timedelta
import json
import uuid
from sqlalchemy import select, and_, or_, func, text
from sqlalchemy.orm import Session, joinedload, selectinload

from .models import (
    Video, Frame, FrameGPS, DetectionRecord, Track, Observation,
    CandidateDuplicateGroup, CandidateDuplicateMember,
    VideoProcessingJob, JobStatus, ProcessingStage,
    Complaint, ComplaintStatus, ComplaintSeverity, ComplaintAuditLog,
    NotificationLog, EscalationEvent
)
from .types import format_point_wkt


class PotholeRepository:
    """Repository managing persistence for the AI Pothole Detection Platform."""

    def __init__(self, session: Session):
        self.session = session

    # --- Videos ---
    def get_video_by_id(self, video_id_str: str) -> Optional[Video]:
        stmt = select(Video).where(Video.video_id == video_id_str)
        return self.session.scalars(stmt).first()

    def create_or_update_video(self, video_meta: Dict[str, Any]) -> Video:
        vid_str = video_meta["video_id"]
        existing = self.get_video_by_id(vid_str)
        if existing:
            existing.file_name = video_meta.get("file_name", existing.file_name)
            existing.file_path = video_meta.get("file_path", existing.file_path)
            existing.file_size_bytes = video_meta.get("file_size_bytes", existing.file_size_bytes)
            existing.width = video_meta.get("width", existing.width)
            existing.height = video_meta.get("height", existing.height)
            existing.fps = video_meta.get("fps", existing.fps)
            existing.total_frames = video_meta.get("total_frames", existing.total_frames)
            existing.duration_sec = video_meta.get("duration_sec", existing.duration_sec)
            existing.fourcc = video_meta.get("fourcc", existing.fourcc)
            return existing

        video = Video(
            video_id=vid_str,
            file_name=video_meta["file_name"],
            file_path=video_meta["file_path"],
            file_size_bytes=video_meta["file_size_bytes"],
            width=video_meta["width"],
            height=video_meta["height"],
            fps=video_meta["fps"],
            total_frames=video_meta["total_frames"],
            duration_sec=video_meta["duration_sec"],
            fourcc=video_meta.get("fourcc"),
        )
        self.session.add(video)
        self.session.flush()
        return video

    # --- Frames & GPS ---
    def get_frame_by_id(self, frame_id_str: str) -> Optional[Frame]:
        stmt = select(Frame).where(Frame.frame_id == frame_id_str)
        return self.session.scalars(stmt).first()

    def create_or_update_frame(self, video_db_id: int, frame_dict: Dict[str, Any]) -> Frame:
        frame_id_str = frame_dict["frame_id"]
        existing = self.get_frame_by_id(frame_id_str)
        abs_ts = None
        if frame_dict.get("absolute_timestamp"):
            try:
                abs_ts = datetime.fromisoformat(frame_dict["absolute_timestamp"])
            except Exception:
                pass

        if existing:
            existing.elapsed_time_sec = frame_dict["elapsed_time_sec"]
            existing.absolute_timestamp = abs_ts
            existing.file_path = frame_dict["file_path"]
            existing.file_size_bytes = frame_dict["file_size_bytes"]
            frame_obj = existing
        else:
            frame_obj = Frame(
                video_id=video_db_id,
                frame_id=frame_id_str,
                frame_number=frame_dict["frame_number"],
                elapsed_time_sec=frame_dict["elapsed_time_sec"],
                absolute_timestamp=abs_ts,
                image_width=frame_dict["image_width"],
                image_height=frame_dict["image_height"],
                file_path=frame_dict["file_path"],
                file_size_bytes=frame_dict["file_size_bytes"],
            )
            self.session.add(frame_obj)
            self.session.flush()

        # Handle Frame GPS
        lat = frame_dict.get("latitude")
        lon = frame_dict.get("longitude")
        geom = format_point_wkt(lat, lon) if (lat is not None and lon is not None) else None

        stmt_gps = select(FrameGPS).where(FrameGPS.frame_id == frame_obj.id)
        gps_rec = self.session.scalars(stmt_gps).first()

        if gps_rec:
            gps_rec.latitude = lat
            gps_rec.longitude = lon
            gps_rec.altitude_m = frame_dict.get("altitude_m")
            gps_rec.speed_mps = frame_dict.get("speed_mps")
            gps_rec.heading_deg = frame_dict.get("heading_deg")
            gps_rec.gps_sync_status = frame_dict.get("gps_sync_status", "NO_GPS_DATA")
            gps_rec.gps_time_delta_sec = frame_dict.get("gps_time_delta_sec")
            gps_rec.provisional_confidence_radius_m = frame_dict.get("gps_confidence_radius_m")
            gps_rec.vehicle_location_geom = geom
            gps_rec.notes = frame_dict.get("notes")
        else:
            new_gps = FrameGPS(
                frame_id=frame_obj.id,
                latitude=lat,
                longitude=lon,
                altitude_m=frame_dict.get("altitude_m"),
                speed_mps=frame_dict.get("speed_mps"),
                heading_deg=frame_dict.get("heading_deg"),
                gps_sync_status=frame_dict.get("gps_sync_status", "NO_GPS_DATA"),
                gps_time_delta_sec=frame_dict.get("gps_time_delta_sec"),
                provisional_confidence_radius_m=frame_dict.get("gps_confidence_radius_m"),
                vehicle_location_geom=geom,
                notes=frame_dict.get("notes"),
            )
            self.session.add(new_gps)

        self.session.flush()
        return frame_obj

    # --- Detections ---
    def insert_detection(self, video_db_id: int, frame_db_id: int, det_dict: Dict[str, Any]) -> DetectionRecord:
        bbox = det_dict["bbox"]
        rec = DetectionRecord(
            frame_id=frame_db_id,
            video_id=video_db_id,
            frame_number=det_dict["frame_number"],
            timestamp_sec=det_dict["timestamp_sec"],
            bbox_x1=float(bbox[0]),
            bbox_y1=float(bbox[1]),
            bbox_x2=float(bbox[2]),
            bbox_y2=float(bbox[3]),
            confidence=float(det_dict["confidence"]),
            class_id=det_dict.get("class_id", 0),
            class_name=det_dict.get("class_name", "pothole"),
        )
        self.session.add(rec)
        return rec

    # --- Tracks ---
    def get_track_by_global_id(self, global_track_id: str) -> Optional[Track]:
        stmt = select(Track).where(Track.global_track_id == global_track_id)
        return self.session.scalars(stmt).first()

    def create_or_update_track(self, video_db_id: int, track_dict: Dict[str, Any]) -> Track:
        global_id = track_dict["global_track_id"]
        existing = self.get_track_by_global_id(global_id)
        if existing:
            existing.last_frame_number = track_dict["last_frame_number"]
            existing.detection_count = track_dict["detection_count"]
            existing.duration_sec = track_dict["duration_sec"]
            existing.avg_confidence = track_dict["avg_confidence"]
            existing.max_confidence = track_dict["max_confidence"]
            return existing

        track = Track(
            video_id=video_db_id,
            track_id=track_dict["track_id"],
            global_track_id=global_id,
            first_frame_number=track_dict["first_frame_number"],
            last_frame_number=track_dict["last_frame_number"],
            detection_count=track_dict["detection_count"],
            duration_sec=track_dict["duration_sec"],
            avg_confidence=track_dict["avg_confidence"],
            max_confidence=track_dict["max_confidence"],
        )
        self.session.add(track)
        self.session.flush()
        return track

    # --- Observations ---
    def get_observation_by_id(self, observation_id: str) -> Optional[Observation]:
        stmt = select(Observation).where(Observation.observation_id == observation_id)
        return self.session.scalars(stmt).first()

    def create_or_update_observation(
        self, video_db_id: int, track_db_id: int, obs_dict: Dict[str, Any]
    ) -> Observation:
        obs_id_str = obs_dict["observation_id"]
        existing = self.get_observation_by_id(obs_id_str)

        lat = obs_dict.get("representative_latitude")
        lon = obs_dict.get("representative_longitude")
        geom = format_point_wkt(lat, lon) if (lat is not None and lon is not None) else None

        bbox = obs_dict["best_bbox"]
        bbox_json = json.dumps(obs_dict.get("bbox_history", []))
        statuses_str = ",".join(obs_dict.get("gps_sync_statuses", []))

        if existing:
            existing.detection_count = obs_dict["detection_count"]
            existing.avg_confidence = obs_dict["avg_confidence"]
            existing.max_confidence = obs_dict["max_confidence"]
            existing.vehicle_observation_latitude = lat
            existing.vehicle_observation_longitude = lon
            existing.vehicle_observation_altitude_m = obs_dict.get("representative_altitude_m")
            existing.provisional_confidence_radius_m = obs_dict.get("provisional_confidence_radius_m")
            existing.vehicle_observation_geom = geom
            return existing

        obs = Observation(
            observation_id=obs_id_str,
            video_id=video_db_id,
            track_id=track_db_id,
            global_track_id=obs_dict["global_track_id"],
            first_frame_id=obs_dict["first_frame_id"],
            last_frame_id=obs_dict["last_frame_id"],
            best_frame_id=obs_dict["best_frame_id"],
            detection_count=obs_dict["detection_count"],
            first_timestamp_sec=obs_dict["first_timestamp_sec"],
            last_timestamp_sec=obs_dict["last_timestamp_sec"],
            duration_sec=obs_dict["duration_sec"],
            avg_confidence=obs_dict["avg_confidence"],
            max_confidence=obs_dict["max_confidence"],
            best_bbox_x1=float(bbox[0]),
            best_bbox_y1=float(bbox[1]),
            best_bbox_x2=float(bbox[2]),
            best_bbox_y2=float(bbox[3]),
            bbox_history_json=bbox_json,
            gps_sync_statuses=statuses_str,
            vehicle_observation_latitude=lat,
            vehicle_observation_longitude=lon,
            vehicle_observation_altitude_m=obs_dict.get("representative_altitude_m"),
            provisional_confidence_radius_m=obs_dict.get("provisional_confidence_radius_m"),
            vehicle_observation_geom=geom,
            safety_disclaimer=obs_dict.get(
                "notes",
                "Vehicle GPS observation location. Note: Vehicle position != exact road defect position. Confidence radius is provisional."
            ),
        )
        self.session.add(obs)
        self.session.flush()
        return obs

    # --- Candidate Duplicate Groups ---
    def get_duplicate_group_by_id(self, group_id: str) -> Optional[CandidateDuplicateGroup]:
        stmt = select(CandidateDuplicateGroup).where(CandidateDuplicateGroup.group_id == group_id)
        return self.session.scalars(stmt).first()

    def create_or_update_duplicate_group(self, group_dict: Dict[str, Any]) -> CandidateDuplicateGroup:
        grp_id = group_dict["group_id"]
        existing = self.get_duplicate_group_by_id(grp_id)

        lat = group_dict["centroid_latitude"]
        lon = group_dict["centroid_longitude"]
        geom = format_point_wkt(lat, lon)

        if existing:
            existing.member_count = group_dict["member_count"]
            existing.max_pairwise_distance_m = group_dict["max_pairwise_distance_m"]
            existing.match_confidence = group_dict["match_confidence"]
            existing.match_reason = group_dict["match_reason"]
            return existing

        grp = CandidateDuplicateGroup(
            group_id=grp_id,
            member_count=group_dict["member_count"],
            is_cross_video=group_dict.get("is_cross_video", False),
            centroid_latitude=lat,
            centroid_longitude=lon,
            centroid_geom=geom,
            max_pairwise_distance_m=group_dict["max_pairwise_distance_m"],
            match_confidence=group_dict["match_confidence"],
            match_reason=group_dict["match_reason"],
            safety_disclaimer=group_dict.get(
                "safety_disclaimer",
                "Candidate duplicate group based on vehicle observation proximity. Exact physical identity unverified."
            ),
        )
        self.session.add(grp)
        self.session.flush()
        return grp

    def add_observation_to_group(self, group_db_id: int, obs_db_id: int):
        stmt = select(CandidateDuplicateMember).where(
            and_(
                CandidateDuplicateMember.group_id == group_db_id,
                CandidateDuplicateMember.observation_id == obs_db_id
            )
        )
        existing = self.session.scalars(stmt).first()
        if not existing:
            member = CandidateDuplicateMember(group_id=group_db_id, observation_id=obs_db_id)
            self.session.add(member)
            self.session.flush()

    # --- Query & Retrieval Operations (Phase 6 API) ---

    def list_videos(self, limit: int = 50, offset: int = 0) -> Tuple[List[Video], int]:
        total = self.session.scalar(select(func.count(Video.id))) or 0
        stmt = select(Video).order_by(Video.created_at.desc()).offset(offset).limit(limit)
        items = list(self.session.scalars(stmt).all())
        return items, total

    def delete_video(self, video_id_str: str) -> bool:
        video = self.get_video_by_id(video_id_str)
        if not video:
            return False
        self.session.delete(video)
        self.session.flush()
        return True

    def get_video_counts(self, video_db_id: int) -> Dict[str, int]:
        frame_count = self.session.scalar(select(func.count(Frame.id)).where(Frame.video_id == video_db_id)) or 0
        track_count = self.session.scalar(select(func.count(Track.id)).where(Track.video_id == video_db_id)) or 0
        obs_count = self.session.scalar(select(func.count(Observation.id)).where(Observation.video_id == video_db_id)) or 0
        det_count = self.session.scalar(select(func.count(DetectionRecord.id)).where(DetectionRecord.video_id == video_db_id)) or 0
        return {
            "frame_count": frame_count,
            "track_count": track_count,
            "observation_count": obs_count,
            "detection_count": det_count,
        }

    def list_frames_by_video(
        self, video_id_str: str, limit: int = 100, offset: int = 0
    ) -> Tuple[List[Frame], int]:
        video = self.get_video_by_id(video_id_str)
        if not video:
            return [], 0
        total = self.session.scalar(
            select(func.count(Frame.id)).where(Frame.video_id == video.id)
        ) or 0
        stmt = (
            select(Frame)
            .options(joinedload(Frame.gps_observation))
            .where(Frame.video_id == video.id)
            .order_by(Frame.frame_number.asc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).unique().all())
        return items, total

    def get_frame_detail(self, frame_id_str: str) -> Optional[Frame]:
        stmt = (
            select(Frame)
            .options(joinedload(Frame.gps_observation), selectinload(Frame.detections))
            .where(Frame.frame_id == frame_id_str)
        )
        return self.session.scalars(stmt).unique().first()

    def list_detections_by_video(
        self, video_id_str: str, min_confidence: Optional[float] = None, limit: int = 100, offset: int = 0
    ) -> Tuple[List[DetectionRecord], int]:
        video = self.get_video_by_id(video_id_str)
        if not video:
            return [], 0
        filters = [DetectionRecord.video_id == video.id]
        if min_confidence is not None:
            filters.append(DetectionRecord.confidence >= min_confidence)

        total = self.session.scalar(
            select(func.count(DetectionRecord.id)).where(and_(*filters))
        ) or 0
        stmt = (
            select(DetectionRecord)
            .where(and_(*filters))
            .order_by(DetectionRecord.frame_number.asc(), DetectionRecord.id.asc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).all())
        return items, total

    def get_detection_by_id(self, detection_id: int) -> Optional[DetectionRecord]:
        stmt = select(DetectionRecord).where(DetectionRecord.id == detection_id)
        return self.session.scalars(stmt).first()

    def list_tracks_by_video(
        self, video_id_str: str, limit: int = 100, offset: int = 0
    ) -> Tuple[List[Track], int]:
        video = self.get_video_by_id(video_id_str)
        if not video:
            return [], 0
        total = self.session.scalar(
            select(func.count(Track.id)).where(Track.video_id == video.id)
        ) or 0
        stmt = (
            select(Track)
            .where(Track.video_id == video.id)
            .order_by(Track.track_id.asc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).all())
        return items, total

    def get_track_by_identifier(self, track_identifier: str) -> Optional[Track]:
        stmt = select(Track).where(Track.global_track_id == track_identifier)
        track = self.session.scalars(stmt).first()
        if track:
            return track
        if track_identifier.isdigit():
            int_id = int(track_identifier)
            stmt_pk = select(Track).where((Track.id == int_id) | (Track.track_id == int_id))
            return self.session.scalars(stmt_pk).first()
        return None

    def list_observations(
        self,
        video_id_str: Optional[str] = None,
        min_confidence: Optional[float] = None,
        has_gps: Optional[bool] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Observation], int]:
        filters = []
        if video_id_str:
            video = self.get_video_by_id(video_id_str)
            if not video:
                return [], 0
            filters.append(Observation.video_id == video.id)
        if min_confidence is not None:
            filters.append(Observation.max_confidence >= min_confidence)
        if has_gps is True:
            filters.append(Observation.vehicle_observation_latitude.isnot(None))
        elif has_gps is False:
            filters.append(Observation.vehicle_observation_latitude.is_(None))

        where_clause = and_(*filters) if filters else True
        total = self.session.scalar(
            select(func.count(Observation.id)).where(where_clause)
        ) or 0
        stmt = (
            select(Observation)
            .options(joinedload(Observation.video))
            .where(where_clause)
            .order_by(Observation.id.asc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).unique().all())
        return items, total

    def get_observation_detail(self, observation_id: str) -> Optional[Observation]:
        stmt = (
            select(Observation)
            .options(
                joinedload(Observation.video),
                joinedload(Observation.track),
                selectinload(Observation.duplicate_memberships).joinedload(CandidateDuplicateMember.group),
            )
            .where(Observation.observation_id == observation_id)
        )
        return self.session.scalars(stmt).unique().first()

    def list_duplicate_groups(
        self, limit: int = 50, offset: int = 0
    ) -> Tuple[List[CandidateDuplicateGroup], int]:
        total = self.session.scalar(select(func.count(CandidateDuplicateGroup.id))) or 0
        stmt = (
            select(CandidateDuplicateGroup)
            .options(
                selectinload(CandidateDuplicateGroup.members)
                .joinedload(CandidateDuplicateMember.observation)
                .joinedload(Observation.video)
            )
            .order_by(CandidateDuplicateGroup.id.asc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).unique().all())
        return items, total

    def get_duplicate_group_detail(self, group_id: str) -> Optional[CandidateDuplicateGroup]:
        stmt = (
            select(CandidateDuplicateGroup)
            .options(
                selectinload(CandidateDuplicateGroup.members)
                .joinedload(CandidateDuplicateMember.observation)
                .joinedload(Observation.video)
            )
            .where(CandidateDuplicateGroup.group_id == group_id)
        )
        return self.session.scalars(stmt).unique().first()

    def check_db_health(self) -> Dict[str, Any]:
        try:
            self.session.execute(text("SELECT 1"))
            dialect = self.session.bind.dialect.name if self.session.bind else "unknown"
            postgis_avail = False
            if dialect == "postgresql":
                try:
                    res = self.session.execute(
                        text("SELECT extname FROM pg_extension WHERE extname = 'postgis'")
                    ).scalar()
                    postgis_avail = bool(res)
                except Exception:
                    postgis_avail = False
            return {
                "connected": True,
                "dialect": dialect,
                "postgis_available": postgis_avail,
            }
        except Exception as e:
            return {
                "connected": False,
                "dialect": "unreachable",
                "postgis_available": False,
                "error": str(e),
            }

    # ==========================================================================
    # PHASE 7: VIDEO PROCESSING JOBS
    # ==========================================================================

    def create_job(
        self,
        video_db_id: int,
        idempotency_key: str,
        job_id_str: Optional[str] = None,
        parameters: Optional[Dict[str, Any]] = None,
    ) -> VideoProcessingJob:
        # Check if existing job with same idempotency_key
        stmt = select(VideoProcessingJob).where(VideoProcessingJob.idempotency_key == idempotency_key)
        existing = self.session.scalars(stmt).first()
        if existing:
            return existing

        jid = job_id_str or f"job_{uuid.uuid4().hex[:12]}"
        params_json = json.dumps(parameters or {})

        job = VideoProcessingJob(
            job_id=jid,
            video_id=video_db_id,
            job_status=JobStatus.QUEUED.value,
            processing_stage=ProcessingStage.PENDING.value,
            progress_percentage=0.0,
            attempt_count=0,
            max_attempts=3,
            idempotency_key=idempotency_key,
            parameters_json=params_json,
        )
        self.session.add(job)
        self.session.flush()
        return job

    def get_job_by_id(self, job_id_str: str) -> Optional[VideoProcessingJob]:
        stmt = (
            select(VideoProcessingJob)
            .options(joinedload(VideoProcessingJob.video))
            .where(VideoProcessingJob.job_id == job_id_str)
        )
        return self.session.scalars(stmt).first()

    def get_active_job_for_video(self, video_db_id: int) -> Optional[VideoProcessingJob]:
        stmt = select(VideoProcessingJob).where(
            and_(
                VideoProcessingJob.video_id == video_db_id,
                VideoProcessingJob.job_status.in_([JobStatus.QUEUED.value, JobStatus.PROCESSING.value]),
            )
        )
        return self.session.scalars(stmt).first()

    def update_job_status(
        self,
        job_id_str: str,
        status: JobStatus,
        stage: Optional[ProcessingStage] = None,
        progress: Optional[float] = None,
        error_code: Optional[str] = None,
        error_msg: Optional[str] = None,
        duration_sec: Optional[float] = None,
    ) -> Optional[VideoProcessingJob]:
        job = self.get_job_by_id(job_id_str)
        if not job:
            return None

        job.job_status = status.value if hasattr(status, "value") else str(status)
        if stage:
            job.processing_stage = stage.value if hasattr(stage, "value") else str(stage)
        if progress is not None:
            job.progress_percentage = min(100.0, max(0.0, progress))

        now_utc = datetime.now(timezone.utc)
        if status == JobStatus.PROCESSING and not job.started_at:
            job.started_at = now_utc
            job.attempt_count += 1
        elif status in (JobStatus.COMPLETED, JobStatus.FAILED, JobStatus.WAITING_FOR_MODEL):
            job.completed_at = now_utc

        if error_code:
            job.last_error_code = error_code
        if error_msg:
            job.safe_error_message = error_msg
        if duration_sec is not None:
            job.duration_sec = duration_sec

        self.session.flush()
        return job

    def list_jobs(
        self,
        video_id_str: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[VideoProcessingJob], int]:
        filters = []
        if video_id_str:
            video = self.get_video_by_id(video_id_str)
            if not video:
                return [], 0
            filters.append(VideoProcessingJob.video_id == video.id)
        if status:
            filters.append(VideoProcessingJob.job_status == status)

        where_clause = and_(*filters) if filters else True
        total = self.session.scalar(select(func.count(VideoProcessingJob.id)).where(where_clause)) or 0
        stmt = (
            select(VideoProcessingJob)
            .options(joinedload(VideoProcessingJob.video))
            .where(where_clause)
            .order_by(VideoProcessingJob.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).all())
        return items, total

    # ==========================================================================
    # PHASE 7: COMPLAINTS & AUDIT LOGS
    # ==========================================================================

    def create_complaint(
        self,
        observation_id: str,
        title: str,
        description: str,
        severity: str = "MEDIUM",
        evidence_urls: Optional[List[str]] = None,
        actor: str = "SYSTEM",
    ) -> Complaint:
        obs = self.get_observation_by_id(observation_id)
        if not obs:
            raise ValueError(f"Observation '{observation_id}' not found.")

        complaint_id = f"cmp_{uuid.uuid4().hex[:12]}"
        evidence_json = json.dumps(evidence_urls or [])

        complaint = Complaint(
            complaint_id=complaint_id,
            observation_id=obs.id,
            status=ComplaintStatus.DRAFT.value,
            severity=severity.upper(),
            title=title,
            description=description,
            evidence_urls_json=evidence_json,
            vehicle_observation_latitude=obs.vehicle_observation_latitude,
            vehicle_observation_longitude=obs.vehicle_observation_longitude,
            provisional_confidence_radius_m=obs.provisional_confidence_radius_m,
            safety_disclaimer=obs.safety_disclaimer,
            approval_status="PENDING",
            current_escalation_level=0,
            requires_manual_escalation=False,
        )
        self.session.add(complaint)
        self.session.flush()

        # Record Audit Log
        audit = ComplaintAuditLog(
            complaint_id=complaint.id,
            action="CREATED",
            from_status=None,
            to_status=ComplaintStatus.DRAFT.value,
            actor=actor,
            details=f"Complaint created for observation {observation_id} in DRAFT state.",
        )
        self.session.add(audit)
        self.session.flush()
        return complaint

    def get_complaint_by_id(self, complaint_id_str: str) -> Optional[Complaint]:
        stmt = (
            select(Complaint)
            .options(
                joinedload(Complaint.observation),
                selectinload(Complaint.audit_logs),
                selectinload(Complaint.notifications),
                selectinload(Complaint.escalation_events),
            )
            .where(Complaint.complaint_id == complaint_id_str)
        )
        return self.session.scalars(stmt).first()

    def list_complaints(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Complaint], int]:
        filters = []
        if status:
            filters.append(Complaint.status == status)
        if severity:
            filters.append(Complaint.severity == severity.upper())

        where_clause = and_(*filters) if filters else True
        total = self.session.scalar(select(func.count(Complaint.id)).where(where_clause)) or 0
        stmt = (
            select(Complaint)
            .options(joinedload(Complaint.observation))
            .where(where_clause)
            .order_by(Complaint.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).all())
        return items, total

    def approve_complaint(
        self,
        complaint_id_str: str,
        approved_by: str,
        assigned_officer_id: Optional[str] = None,
        assigned_officer_name: Optional[str] = None,
        assigned_officer_email: Optional[str] = None,
        jurisdiction: Optional[str] = None,
    ) -> Complaint:
        complaint = self.get_complaint_by_id(complaint_id_str)
        if not complaint:
            raise ValueError(f"Complaint '{complaint_id_str}' not found.")

        if complaint.status not in (ComplaintStatus.DRAFT.value, ComplaintStatus.PENDING_REVIEW.value):
            raise ValueError(f"Cannot approve complaint in status '{complaint.status}'. Must be DRAFT or PENDING_REVIEW.")

        old_status = complaint.status
        now_utc = datetime.now(timezone.utc)
        complaint.status = ComplaintStatus.APPROVED.value
        complaint.approval_status = "APPROVED"
        complaint.approved_by = approved_by
        complaint.approved_at = now_utc

        if assigned_officer_id:
            complaint.assigned_officer_id = assigned_officer_id
        if assigned_officer_name:
            complaint.assigned_officer_name = assigned_officer_name
        if assigned_officer_email:
            complaint.assigned_officer_email = assigned_officer_email
        if jurisdiction:
            complaint.jurisdiction = jurisdiction

        audit = ComplaintAuditLog(
            complaint_id=complaint.id,
            action="APPROVED",
            from_status=old_status,
            to_status=ComplaintStatus.APPROVED.value,
            actor=approved_by,
            details=f"Complaint approved by {approved_by}. Ready for submission.",
        )
        self.session.add(audit)
        self.session.flush()
        return complaint

    def reject_complaint(
        self,
        complaint_id_str: str,
        rejected_by: str,
        reason: str,
    ) -> Complaint:
        complaint = self.get_complaint_by_id(complaint_id_str)
        if not complaint:
            raise ValueError(f"Complaint '{complaint_id_str}' not found.")

        if complaint.status not in (ComplaintStatus.DRAFT.value, ComplaintStatus.PENDING_REVIEW.value):
            raise ValueError(f"Cannot reject complaint in status '{complaint.status}'. Must be DRAFT or PENDING_REVIEW.")

        old_status = complaint.status
        complaint.status = ComplaintStatus.REJECTED.value
        complaint.approval_status = "REJECTED"

        audit = ComplaintAuditLog(
            complaint_id=complaint.id,
            action="REJECTED",
            from_status=old_status,
            to_status=ComplaintStatus.REJECTED.value,
            actor=rejected_by,
            details=f"Complaint rejected by {rejected_by}: {reason}",
        )
        self.session.add(audit)
        self.session.flush()
        return complaint

    def submit_complaint(
        self,
        complaint_id_str: str,
        actor: str = "SYSTEM",
        escalation_timeout_hours: int = 24,
    ) -> Complaint:
        complaint = self.get_complaint_by_id(complaint_id_str)
        if not complaint:
            raise ValueError(f"Complaint '{complaint_id_str}' not found.")

        if complaint.status != ComplaintStatus.APPROVED.value:
            raise ValueError(f"Complaint must be in APPROVED state to submit. Current status: '{complaint.status}'.")

        old_status = complaint.status
        now_utc = datetime.now(timezone.utc)
        complaint.status = ComplaintStatus.SUBMITTED.value
        complaint.submitted_at = now_utc
        complaint.current_escalation_level = 1
        # Start 24-hour escalation clock strictly upon confirmed submission
        complaint.escalation_deadline_utc = now_utc + timedelta(hours=escalation_timeout_hours)

        audit = ComplaintAuditLog(
            complaint_id=complaint.id,
            action="SUBMITTED",
            from_status=old_status,
            to_status=ComplaintStatus.SUBMITTED.value,
            actor=actor,
            details=f"Complaint officially dispatched. 24h escalation deadline set to {complaint.escalation_deadline_utc.isoformat()}.",
        )
        self.session.add(audit)
        self.session.flush()
        return complaint

    def acknowledge_complaint(
        self,
        complaint_id_str: str,
        acknowledged_by: str,
        source: str = "API",
    ) -> Complaint:
        complaint = self.get_complaint_by_id(complaint_id_str)
        if not complaint:
            raise ValueError(f"Complaint '{complaint_id_str}' not found.")

        if complaint.status not in (ComplaintStatus.SUBMITTED.value, ComplaintStatus.ESCALATED.value):
            raise ValueError(
                f"Complaint cannot be acknowledged in status '{complaint.status}'. "
                "Must be SUBMITTED or ESCALATED."
            )

        old_status = complaint.status
        now_utc = datetime.now(timezone.utc)
        complaint.status = ComplaintStatus.ACKNOWLEDGED.value
        complaint.acknowledged_at = now_utc
        complaint.acknowledged_by = acknowledged_by
        complaint.acknowledgement_source = source

        audit = ComplaintAuditLog(
            complaint_id=complaint.id,
            action="ACKNOWLEDGED",
            from_status=old_status,
            to_status=ComplaintStatus.ACKNOWLEDGED.value,
            actor=acknowledged_by,
            details=f"Acknowledged by officer '{acknowledged_by}' via {source}. Escalation stopped.",
        )
        self.session.add(audit)
        self.session.flush()
        return complaint

    def get_complaint_audit_history(self, complaint_id_str: str) -> List[ComplaintAuditLog]:
        complaint = self.get_complaint_by_id(complaint_id_str)
        if not complaint:
            return []
        stmt = (
            select(ComplaintAuditLog)
            .where(ComplaintAuditLog.complaint_id == complaint.id)
            .order_by(ComplaintAuditLog.created_at.asc())
        )
        return list(self.session.scalars(stmt).all())

    def get_pending_escalations(self, now_utc: datetime) -> List[Complaint]:
        """
        Query complaints that are in SUBMITTED state, past their 24-hour deadline,
        and not yet acknowledged.
        """
        stmt = (
            select(Complaint)
            .options(joinedload(Complaint.observation))
            .where(
                and_(
                    Complaint.status == ComplaintStatus.SUBMITTED.value,
                    Complaint.escalation_deadline_utc <= now_utc,
                    Complaint.acknowledged_at.is_(None),
                )
            )
        )
        return list(self.session.scalars(stmt).all())

    # ==========================================================================
    # PHASE 7: NOTIFICATIONS & ESCALATION EVENTS
    # ==========================================================================

    def create_notification_log(
        self,
        complaint_db_id: int,
        notification_type: str,
        recipient_email: str,
        subject: str,
        idempotency_key: str,
        recipient_name: Optional[str] = None,
        provider: str = "mock",
    ) -> NotificationLog:
        stmt = select(NotificationLog).where(NotificationLog.idempotency_key == idempotency_key)
        existing = self.session.scalars(stmt).first()
        if existing:
            return existing

        notif_id = f"notif_{uuid.uuid4().hex[:12]}"
        log = NotificationLog(
            notification_id=notif_id,
            complaint_id=complaint_db_id,
            notification_type=notification_type,
            recipient_email=recipient_email,
            recipient_name=recipient_name,
            subject=subject,
            provider=provider,
            status="PENDING",
            idempotency_key=idempotency_key,
        )
        self.session.add(log)
        self.session.flush()
        return log

    def update_notification_status(
        self,
        notification_id: str,
        status: str,
        error_message: Optional[str] = None,
    ) -> Optional[NotificationLog]:
        stmt = select(NotificationLog).where(NotificationLog.notification_id == notification_id)
        log = self.session.scalars(stmt).first()
        if not log:
            return None

        log.status = status
        if status == "SENT":
            log.sent_at = datetime.now(timezone.utc)
        if error_message:
            log.error_message = error_message
        self.session.flush()
        return log

    def create_escalation_event(
        self,
        complaint_db_id: int,
        escalation_level: int,
        deadline_utc: datetime,
        previous_officer_id: Optional[str] = None,
        escalated_to_officer_id: Optional[str] = None,
        escalation_status: str = "DISPATCHED",
        notes: Optional[str] = None,
    ) -> EscalationEvent:
        eid = f"esc_{uuid.uuid4().hex[:12]}"
        event = EscalationEvent(
            event_id=eid,
            complaint_id=complaint_db_id,
            escalation_level=escalation_level,
            deadline_utc=deadline_utc,
            previous_officer_id=previous_officer_id,
            escalated_to_officer_id=escalated_to_officer_id,
            escalation_status=escalation_status,
            notes=notes,
        )
        self.session.add(event)
        self.session.flush()
        return event

    def list_escalations(
        self, limit: int = 50, offset: int = 0
    ) -> Tuple[List[EscalationEvent], int]:
        total = self.session.scalar(select(func.count(EscalationEvent.id))) or 0
        stmt = (
            select(EscalationEvent)
            .options(joinedload(EscalationEvent.complaint))
            .order_by(EscalationEvent.triggered_at.desc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.session.scalars(stmt).all())
        return items, total

    def get_escalation_event(self, event_id: str) -> Optional[EscalationEvent]:
        stmt = (
            select(EscalationEvent)
            .options(joinedload(EscalationEvent.complaint))
            .where(EscalationEvent.event_id == event_id)
        )
        return self.session.scalars(stmt).first()


