"""
Frame Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field


class FrameGPSInfo(BaseModel):
    """
    Vehicle GPS receiver observation at frame timestamp.
    
    SAFETY RULE: Represents vehicle receiver position, NOT exact defect position.
    """
    gps_sync_status: str = Field(..., description="GPS sync status (e.g. EXACT_MATCH, INTERPOLATED, NO_GPS_DATA)")
    latitude: Optional[float] = Field(None, description="Vehicle receiver latitude")
    longitude: Optional[float] = Field(None, description="Vehicle receiver longitude")
    altitude_m: Optional[float] = Field(None, description="Vehicle receiver altitude in meters")
    speed_mps: Optional[float] = Field(None, description="Vehicle speed in meters per second")
    heading_deg: Optional[float] = Field(None, description="Vehicle heading in degrees")
    provisional_confidence_radius_m: Optional[float] = Field(
        None, description="Provisional confidence radius around vehicle position"
    )
    notes: Optional[str] = Field(None, description="GPS synchronization notes")

    model_config = ConfigDict(from_attributes=True)


class FrameSummary(BaseModel):
    """Summary of an individual extracted video frame."""
    frame_id: str = Field(..., description="Deterministic frame identifier")
    video_id: str = Field(..., description="Source video identifier")
    frame_number: int = Field(..., description="Sequential frame index")
    elapsed_time_sec: float = Field(..., description="Elapsed time in seconds from video start")
    absolute_timestamp: Optional[datetime] = Field(None, description="Absolute UTC timestamp if synchronized")
    image_width: int = Field(..., description="Frame image width")
    image_height: int = Field(..., description="Frame image height")
    file_size_bytes: int = Field(..., description="Extracted frame image size in bytes")
    gps: Optional[FrameGPSInfo] = Field(None, description="Vehicle GPS receiver position")

    model_config = ConfigDict(from_attributes=True)


class FrameDetail(FrameSummary):
    """Detailed frame record including detection count and storage path."""
    file_path: str = Field(..., description="Relative storage path or key")
    detections_count: int = Field(default=0, description="Number of pothole detections on this frame")
    created_at: datetime = Field(..., description="Extraction record timestamp")

    model_config = ConfigDict(from_attributes=True)
