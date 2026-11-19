"""
Observation Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field
from .detection import BoundingBox


class VehicleObservationLocation(BaseModel):
    """
    Vehicle GPS fix associated with observation.
    
    CRITICAL GOVERNANCE RULE:
    Vehicle GPS position != verified road defect position.
    """
    latitude: Optional[float] = Field(None, description="Vehicle observation latitude")
    longitude: Optional[float] = Field(None, description="Vehicle observation longitude")
    altitude_m: Optional[float] = Field(None, description="Vehicle observation altitude in meters")
    provisional_confidence_radius_m: Optional[float] = Field(
        None, description="Provisional confidence radius around vehicle position"
    )
    gps_sync_statuses: List[str] = Field(
        default_factory=list, description="List of GPS synchronization statuses observed across track"
    )


class ObservationSummary(BaseModel):
    """Consolidated track-level pothole observation with vehicle observation coordinates."""
    observation_id: str = Field(..., description="Unique observation identifier")
    video_id: str = Field(..., description="Source video identifier")
    global_track_id: str = Field(..., description="Associated multi-object track ID")
    best_frame_id: str = Field(..., description="ID of the frame with peak detection confidence")
    detection_count: int = Field(..., description="Number of supporting detections")
    duration_sec: float = Field(..., description="Observation duration in seconds")
    avg_confidence: float = Field(..., description="Average detection confidence")
    max_confidence: float = Field(..., description="Maximum detection confidence")
    best_bbox: BoundingBox = Field(..., description="Best bounding box on peak confidence frame")
    vehicle_observation: VehicleObservationLocation = Field(
        ..., description="Vehicle GPS receiver position at time of observation"
    )
    safety_disclaimer: str = Field(
        ..., description="Legal/governance disclaimer regarding coordinate interpretation"
    )
    created_at: datetime = Field(..., description="Observation creation timestamp")

    model_config = ConfigDict(from_attributes=True)


class ObservationDetail(ObservationSummary):
    """Detailed observation record including bbox history and duplicate cluster memberships."""
    first_frame_id: str = Field(..., description="Initial frame of observation")
    last_frame_id: str = Field(..., description="Final frame of observation")
    first_timestamp_sec: float = Field(..., description="Start timestamp")
    last_timestamp_sec: float = Field(..., description="End timestamp")
    candidate_group_ids: List[str] = Field(
        default_factory=list, description="IDs of candidate duplicate groups containing this observation"
    )
    bbox_history: List[Dict[str, Any]] = Field(
        default_factory=list, description="Chronological history of bounding boxes and confidences"
    )

    model_config = ConfigDict(from_attributes=True)
