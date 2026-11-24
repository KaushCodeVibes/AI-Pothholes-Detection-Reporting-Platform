"""
Pipeline Query & Entity Mapping Service
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import json
import logging
from pathlib import Path
from typing import List, Optional, Tuple, Dict, Any

from src.api.exceptions import (
    VideoNotFoundError,
    FrameNotFoundError,
    DetectionNotFoundError,
    TrackNotFoundError,
    ObservationNotFoundError,
    DuplicateGroupNotFoundError,
)
from src.api.schemas.video import VideoSummary, VideoDetail
from src.api.schemas.frame import FrameSummary, FrameDetail, FrameGPSInfo
from src.api.schemas.detection import DetectionResponse, BoundingBox
from src.api.schemas.track import TrackResponse
from src.api.schemas.observation import (
    ObservationSummary,
    ObservationDetail,
    VehicleObservationLocation,
)
from src.api.schemas.duplicate import (
    CandidateDuplicateGroupSummary,
    CandidateDuplicateGroupDetail,
    CandidateMemberSummary,
)
from src.database.models import (
    Video,
    Frame,
    DetectionRecord,
    Track,
    Observation,
    CandidateDuplicateGroup,
)
from src.database.repository import PotholeRepository

logger = logging.getLogger(__name__)


class PipelineService:
    """Service providing mapped responses from database queries with strict location governance."""

    def __init__(self, repo: PotholeRepository):
        self.repo = repo

    # --- Videos ---
    def get_videos_page(self, limit: int = 50, offset: int = 0) -> Tuple[List[VideoSummary], int]:
        videos, total = self.repo.list_videos(limit=limit, offset=offset)
        items = []
        for v in videos:
            annotated_file = Path("data/processed/annotated") / f"{v.video_id}_annotated.mp4"
            has_ann = (v.annotated_video_path and Path(v.annotated_video_path).is_file()) or annotated_file.is_file()
            summary = VideoSummary(
                video_id=v.video_id,
                file_name=v.file_name,
                file_size_bytes=v.file_size_bytes,
                width=v.width,
                height=v.height,
                fps=v.fps,
                total_frames=v.total_frames,
                duration_sec=v.duration_sec,
                fourcc=v.fourcc,
                location_id=v.location_id,
                annotated_video_path=str(annotated_file) if has_ann else None,
                has_annotated_video=bool(has_ann),
                created_at=v.created_at,
            )
            items.append(summary)
        return items, total

    def get_video_detail(self, video_id: str) -> VideoDetail:
        video = self.repo.get_video_by_id(video_id)
        if not video:
            raise VideoNotFoundError(f"Video '{video_id}' not found.")

        annotated_file = Path("data/processed/annotated") / f"{video.video_id}_annotated.mp4"
        has_ann = (video.annotated_video_path and Path(video.annotated_video_path).is_file()) or annotated_file.is_file()

        counts = self.repo.get_video_counts(video.id)
        return VideoDetail(
            video_id=video.video_id,
            file_name=video.file_name,
            file_size_bytes=video.file_size_bytes,
            width=video.width,
            height=video.height,
            fps=video.fps,
            total_frames=video.total_frames,
            duration_sec=video.duration_sec,
            fourcc=video.fourcc,
            location_id=video.location_id,
            annotated_video_path=str(annotated_file) if has_ann else None,
            has_annotated_video=bool(has_ann),
            created_at=video.created_at,
            storage_key=video.file_path,
            frame_count=counts["frame_count"],
            track_count=counts["track_count"],
            observation_count=counts["observation_count"],
            detection_count=counts["detection_count"],
        )

    # --- Frames ---
    def get_frames_for_video(
        self, video_id: str, limit: int = 100, offset: int = 0
    ) -> Tuple[List[FrameSummary], int]:
        video = self.repo.get_video_by_id(video_id)
        if not video:
            raise VideoNotFoundError(f"Video '{video_id}' not found.")

        frames, total = self.repo.list_frames_by_video(video_id, limit=limit, offset=offset)
        items = []
        for f in frames:
            gps_info = None
            if f.gps_observation:
                gps = f.gps_observation
                gps_info = FrameGPSInfo(
                    gps_sync_status=gps.gps_sync_status,
                    latitude=gps.latitude,
                    longitude=gps.longitude,
                    altitude_m=gps.altitude_m,
                    speed_mps=gps.speed_mps,
                    heading_deg=gps.heading_deg,
                    provisional_confidence_radius_m=gps.provisional_confidence_radius_m,
                    notes=gps.notes,
                )
            items.append(
                FrameSummary(
                    frame_id=f.frame_id,
                    video_id=video_id,
                    frame_number=f.frame_number,
                    elapsed_time_sec=f.elapsed_time_sec,
                    absolute_timestamp=f.absolute_timestamp,
                    image_width=f.image_width,
                    image_height=f.image_height,
                    file_size_bytes=f.file_size_bytes,
                    gps=gps_info,
                )
            )
        return items, total

    def get_frame_detail(self, frame_id: str) -> FrameDetail:
        frame = self.repo.get_frame_detail(frame_id)
        if not frame:
            raise FrameNotFoundError(f"Frame '{frame_id}' not found.")

        gps_info = None
        if frame.gps_observation:
            gps = frame.gps_observation
            gps_info = FrameGPSInfo(
                gps_sync_status=gps.gps_sync_status,
                latitude=gps.latitude,
                longitude=gps.longitude,
                altitude_m=gps.altitude_m,
                speed_mps=gps.speed_mps,
                heading_deg=gps.heading_deg,
                provisional_confidence_radius_m=gps.provisional_confidence_radius_m,
                notes=gps.notes,
            )

        video_str = frame.video.video_id if frame.video else "unknown"

        return FrameDetail(
            frame_id=frame.frame_id,
            video_id=video_str,
            frame_number=frame.frame_number,
            elapsed_time_sec=frame.elapsed_time_sec,
            absolute_timestamp=frame.absolute_timestamp,
            image_width=frame.image_width,
            image_height=frame.image_height,
            file_size_bytes=frame.file_size_bytes,
            gps=gps_info,
            file_path=frame.file_path,
            detections_count=len(frame.detections),
            created_at=frame.created_at,
        )

    # --- Detections ---
    def get_detections_for_video(
        self,
        video_id: str,
        min_confidence: Optional[float] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> Tuple[List[DetectionResponse], int]:
        video = self.repo.get_video_by_id(video_id)
        if not video:
            raise VideoNotFoundError(f"Video '{video_id}' not found.")

        records, total = self.repo.list_detections_by_video(
            video_id, min_confidence=min_confidence, limit=limit, offset=offset
        )
        items = []
        for d in records:
            items.append(
                DetectionResponse(
                    id=d.id,
                    frame_id=d.frame.frame_id if d.frame else f"{video_id}_f{d.frame_number:06d}",
                    video_id=video_id,
                    frame_number=d.frame_number,
                    timestamp_sec=d.timestamp_sec,
                    bbox=BoundingBox(
                        x1=d.bbox_x1,
                        y1=d.bbox_y1,
                        x2=d.bbox_x2,
                        y2=d.bbox_y2,
                    ),
                    confidence=d.confidence,
                    class_id=d.class_id,
                    class_name=d.class_name,
                    created_at=d.created_at,
                )
            )
        return items, total

    def get_detection_detail(self, detection_id: int) -> DetectionResponse:
        rec = self.repo.get_detection_by_id(detection_id)
        if not rec:
            raise DetectionNotFoundError(f"Detection with ID '{detection_id}' not found.")

        video_id = rec.video.video_id if rec.video else "unknown"
        frame_id = rec.frame.frame_id if rec.frame else f"{video_id}_f{rec.frame_number:06d}"

        return DetectionResponse(
            id=rec.id,
            frame_id=frame_id,
            video_id=video_id,
            frame_number=rec.frame_number,
            timestamp_sec=rec.timestamp_sec,
            bbox=BoundingBox(
                x1=rec.bbox_x1,
                y1=rec.bbox_y1,
                x2=rec.bbox_x2,
                y2=rec.bbox_y2,
            ),
            confidence=rec.confidence,
            class_id=rec.class_id,
            class_name=rec.class_name,
            created_at=rec.created_at,
        )

    # --- Tracks ---
    def get_tracks_for_video(
        self, video_id: str, limit: int = 100, offset: int = 0
    ) -> Tuple[List[TrackResponse], int]:
        video = self.repo.get_video_by_id(video_id)
        if not video:
            raise VideoNotFoundError(f"Video '{video_id}' not found.")

        tracks, total = self.repo.list_tracks_by_video(video_id, limit=limit, offset=offset)
        items = [
            TrackResponse(
                id=t.id,
                track_id=t.track_id,
                global_track_id=t.global_track_id,
                video_id=video_id,
                first_frame_number=t.first_frame_number,
                last_frame_number=t.last_frame_number,
                detection_count=t.detection_count,
                duration_sec=t.duration_sec,
                avg_confidence=t.avg_confidence,
                max_confidence=t.max_confidence,
                created_at=t.created_at,
            )
            for t in tracks
        ]
        return items, total

    def get_track_detail(self, track_identifier: str) -> TrackResponse:
        track = self.repo.get_track_by_identifier(track_identifier)
        if not track:
            raise TrackNotFoundError(f"Track '{track_identifier}' not found.")

        video_id = track.video.video_id if track.video else "unknown"

        return TrackResponse(
            id=track.id,
            track_id=track.track_id,
            global_track_id=track.global_track_id,
            video_id=video_id,
            first_frame_number=track.first_frame_number,
            last_frame_number=track.last_frame_number,
            detection_count=track.detection_count,
            duration_sec=track.duration_sec,
            avg_confidence=track.avg_confidence,
            max_confidence=track.max_confidence,
            created_at=track.created_at,
        )

    # --- Observations ---
    def _map_observation(self, obs: Observation) -> ObservationSummary:
        video_id = obs.video.video_id if obs.video else "unknown"
        statuses = [s.strip() for s in obs.gps_sync_statuses.split(",") if s.strip()]

        return ObservationSummary(
            observation_id=obs.observation_id,
            video_id=video_id,
            global_track_id=obs.global_track_id,
            best_frame_id=obs.best_frame_id,
            detection_count=obs.detection_count,
            duration_sec=obs.duration_sec,
            avg_confidence=obs.avg_confidence,
            max_confidence=obs.max_confidence,
            best_bbox=BoundingBox(
                x1=obs.best_bbox_x1,
                y1=obs.best_bbox_y1,
                x2=obs.best_bbox_x2,
                y2=obs.best_bbox_y2,
            ),
            vehicle_observation=VehicleObservationLocation(
                latitude=obs.vehicle_observation_latitude,
                longitude=obs.vehicle_observation_longitude,
                altitude_m=obs.vehicle_observation_altitude_m,
                provisional_confidence_radius_m=obs.provisional_confidence_radius_m,
                gps_sync_statuses=statuses,
            ),
            safety_disclaimer=obs.safety_disclaimer,
            created_at=obs.created_at,
        )

    def get_observations_page(
        self,
        video_id: Optional[str] = None,
        min_confidence: Optional[float] = None,
        has_gps: Optional[bool] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[ObservationSummary], int]:
        observations, total = self.repo.list_observations(
            video_id_str=video_id,
            min_confidence=min_confidence,
            has_gps=has_gps,
            limit=limit,
            offset=offset,
        )
        items = [self._map_observation(o) for o in observations]
        return items, total

    def get_observation_detail(self, observation_id: str) -> ObservationDetail:
        obs = self.repo.get_observation_detail(observation_id)
        if not obs:
            raise ObservationNotFoundError(f"Observation '{observation_id}' not found.")

        summary = self._map_observation(obs)
        group_ids = [m.group.group_id for m in obs.duplicate_memberships if m.group]

        bbox_history = []
        if obs.bbox_history_json:
            try:
                bbox_history = json.loads(obs.bbox_history_json)
            except Exception:
                pass

        return ObservationDetail(
            **summary.model_dump(),
            first_frame_id=obs.first_frame_id,
            last_frame_id=obs.last_frame_id,
            first_timestamp_sec=obs.first_timestamp_sec,
            last_timestamp_sec=obs.last_timestamp_sec,
            candidate_group_ids=group_ids,
            bbox_history=bbox_history,
        )

    # --- Candidate Duplicate Groups ---
    def get_duplicate_groups_page(
        self, limit: int = 50, offset: int = 0
    ) -> Tuple[List[CandidateDuplicateGroupSummary], int]:
        groups, total = self.repo.list_duplicate_groups(limit=limit, offset=offset)
        items = [CandidateDuplicateGroupSummary.model_validate(g) for g in groups]
        return items, total

    def get_duplicate_group_detail(self, group_id: str) -> CandidateDuplicateGroupDetail:
        group = self.repo.get_duplicate_group_detail(group_id)
        if not group:
            raise DuplicateGroupNotFoundError(f"Candidate duplicate group '{group_id}' not found.")

        members = []
        for m in group.members:
            if m.observation:
                obs = m.observation
                vid_str = obs.video.video_id if obs.video else "unknown"
                members.append(
                    CandidateMemberSummary(
                        observation_id=obs.observation_id,
                        video_id=vid_str,
                        max_confidence=obs.max_confidence,
                        latitude=obs.vehicle_observation_latitude,
                        longitude=obs.vehicle_observation_longitude,
                    )
                )

        return CandidateDuplicateGroupDetail(
            group_id=group.group_id,
            member_count=group.member_count,
            is_cross_video=group.is_cross_video,
            centroid_latitude=group.centroid_latitude,
            centroid_longitude=group.centroid_longitude,
            max_pairwise_distance_m=group.max_pairwise_distance_m,
            match_confidence=group.match_confidence,
            match_reason=group.match_reason,
            safety_disclaimer=group.safety_disclaimer,
            created_at=group.created_at,
            members=members,
        )
