"""
Video Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class VideoBase(BaseModel):
    video_id: str = Field(..., description="Unique video identifier")
    file_name: str = Field(..., description="Original video filename")
    file_size_bytes: int = Field(..., description="Video file size in bytes")
    width: int = Field(..., description="Frame width in pixels")
    height: int = Field(..., description="Frame height in pixels")
    fps: float = Field(..., description="Frames per second")
    total_frames: int = Field(..., description="Total frame count")
    duration_sec: float = Field(..., description="Video duration in seconds")
    fourcc: Optional[str] = Field(None, description="Video codec FourCC code")


class VideoSummary(VideoBase):
    """Summary of a video for listing views."""
    created_at: datetime = Field(..., description="Upload timestamp")

    model_config = ConfigDict(from_attributes=True)


class VideoDetail(VideoSummary):
    """Detailed video metadata including storage location and pipeline counts."""
    storage_key: str = Field(..., description="Object storage key for the video")
    frame_count: int = Field(default=0, description="Number of extracted frames in database")
    track_count: int = Field(default=0, description="Number of object tracks associated with video")
    observation_count: int = Field(default=0, description="Number of synthesized defect observations")
    detection_count: int = Field(default=0, description="Number of individual frame detections")

    model_config = ConfigDict(from_attributes=True)


class VideoUploadResponse(BaseModel):
    """Response returned upon successful video upload."""
    video_id: str = Field(..., description="Unique video identifier")
    file_name: str = Field(..., description="Sanitized stored filename")
    storage_key: str = Field(..., description="Object storage key")
    file_size_bytes: int = Field(..., description="File size in bytes")
    duration_sec: float = Field(..., description="Video duration in seconds")
    fps: float = Field(..., description="Frames per second")
    resolution: str = Field(..., description="Resolution in WIDTHxHEIGHT format")
    message: str = Field(default="Video uploaded and registered successfully.", description="Status message")
