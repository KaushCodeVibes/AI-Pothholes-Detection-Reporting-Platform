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
from datetime import datetime, timezone
import json
from sqlalchemy import select, and_, func, text
from sqlalchemy.orm import Session, joinedload, selectinload

from .models import (
    Video, Frame, FrameGPS, DetectionRecord, Track, Observation,
    CandidateDuplicateGroup, CandidateDuplicateMember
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

