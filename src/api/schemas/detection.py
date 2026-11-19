"""
Detection Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class BoundingBox(BaseModel):
    """Normalized or pixel coordinates for a detected defect bounding box."""
    x1: float = Field(..., description="Left coordinate")
    y1: float = Field(..., description="Top coordinate")
    x2: float = Field(..., description="Right coordinate")
    y2: float = Field(..., description="Bottom coordinate")


class DetectionResponse(BaseModel):
    """Detection bounding box record on an individual video frame."""
    id: int = Field(..., description="Detection database record ID")
    frame_id: str = Field(..., description="Frame identifier")
    video_id: str = Field(..., description="Source video identifier")
    frame_number: int = Field(..., description="Frame index")
    timestamp_sec: float = Field(..., description="Timestamp in seconds")
    bbox: BoundingBox = Field(..., description="Bounding box [x1, y1, x2, y2]")
    confidence: float = Field(..., description="Detector confidence score [0.0 - 1.0]")
    class_id: int = Field(default=0, description="Class ID")
    class_name: str = Field(default="pothole", description="Detected defect class")
    created_at: datetime = Field(..., description="Detection timestamp")

    model_config = ConfigDict(from_attributes=True)
