"""
Tracking Data Models & Observation Structures
AI Pothole Detection & Government Escalation Platform — Phase 4
"""
from dataclasses import dataclass, field
from enum import Enum
from typing import Tuple, Dict, Any, List, Optional

from ..detection.models import Detection


class TrackState(str, Enum):
    NEW = "NEW"
    TRACKED = "TRACKED"
    LOST = "LOST"
    REMOVED = "REMOVED"


@dataclass
class TrackedDetection:
    """A detection linked to a within-video track ID."""
    detection: Detection
    track_id: int
    global_track_id: str  # {video_id}_track_{track_id}
    state: TrackState = TrackState.TRACKED

    def to_dict(self) -> Dict[str, Any]:
        d = self.detection.to_dict()
        d["track_id"] = self.track_id
        d["global_track_id"] = self.global_track_id
        d["track_state"] = self.state.value
        return d


@dataclass
class TrackObservation:
    """
    Consolidated observation of a single physical pothole tracked across sequential frames.
    
    SAFETY GOVERNANCE:
    The representative GPS location is the vehicle's position, NOT the exact pothole position.
    """
    observation_id: str  # {video_id}_obs_{track_id}
    video_id: str
    track_id: int
    global_track_id: str
    first_frame_number: int
    last_frame_number: int
    first_frame_id: str
    last_frame_id: str
    detection_count: int
    first_timestamp_sec: float
    last_timestamp_sec: float
    duration_sec: float
    avg_confidence: float
    max_confidence: float
    best_frame_id: str
    best_bbox: Tuple[float, float, float, float]
    bbox_history: List[Dict[str, Any]]
    gps_sync_statuses: List[str]
    representative_latitude: Optional[float]
    representative_longitude: Optional[float]
    representative_altitude_m: Optional[float]
    provisional_confidence_radius_m: Optional[float]
    vehicle_gps_observations: List[Dict[str, Any]]
    notes: str = (
        "Vehicle GPS observation location. Note: Vehicle position != exact road defect position. "
        "Confidence radius is provisional."
    )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "observation_id": self.observation_id,
            "video_id": self.video_id,
            "track_id": self.track_id,
            "global_track_id": self.global_track_id,
            "first_frame_number": self.first_frame_number,
            "last_frame_number": self.last_frame_number,
            "first_frame_id": self.first_frame_id,
            "last_frame_id": self.last_frame_id,
            "detection_count": self.detection_count,
            "first_timestamp_sec": round(self.first_timestamp_sec, 4),
            "last_timestamp_sec": round(self.last_timestamp_sec, 4),
            "duration_sec": round(self.duration_sec, 4),
            "avg_confidence": round(self.avg_confidence, 4),
            "max_confidence": round(self.max_confidence, 4),
            "best_frame_id": self.best_frame_id,
            "best_bbox": [round(c, 2) for c in self.best_bbox],
            "bbox_history": self.bbox_history,
            "gps_sync_statuses": self.gps_sync_statuses,
            "representative_latitude": round(self.representative_latitude, 7) if self.representative_latitude is not None else None,
            "representative_longitude": round(self.representative_longitude, 7) if self.representative_longitude is not None else None,
            "representative_altitude_m": round(self.representative_altitude_m, 2) if self.representative_altitude_m is not None else None,
            "provisional_confidence_radius_m": round(self.provisional_confidence_radius_m, 2) if self.provisional_confidence_radius_m is not None else None,
            "vehicle_gps_observations": self.vehicle_gps_observations,
            "notes": self.notes,
        }
