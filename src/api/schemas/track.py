"""
Tracking Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class TrackResponse(BaseModel):
    """Within-video multi-object tracklet maintaining pothole consistency across frames."""
    id: int = Field(..., description="Database primary key")
    track_id: int = Field(..., description="Internal tracker ID within the video")
    global_track_id: str = Field(..., description="Globally unique track ID ({video_id}_track_{id})")
    video_id: str = Field(..., description="Source video identifier")
    first_frame_number: int = Field(..., description="First frame where track appeared")
    last_frame_number: int = Field(..., description="Last frame where track appeared")
    detection_count: int = Field(..., description="Number of detections associated with track")
    duration_sec: float = Field(..., description="Track duration in seconds")
    avg_confidence: float = Field(..., description="Mean detection confidence")
    max_confidence: float = Field(..., description="Peak detection confidence")
    created_at: datetime = Field(..., description="Track creation timestamp")

    model_config = ConfigDict(from_attributes=True)
