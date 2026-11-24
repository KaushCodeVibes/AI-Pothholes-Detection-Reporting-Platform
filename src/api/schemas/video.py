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
    location_id: Optional[str] = Field(None, description="Associated predefined monitoring location identifier")
    annotated_video_path: Optional[str] = Field(None, description="Path to annotated video file")
    has_annotated_video: bool = Field(default=False, description="True if annotated video is available for playback")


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
    location_id: Optional[str] = Field(None, description="Associated monitoring location identifier")
    message: str = Field(default="Video uploaded and registered successfully.", description="Status message")


class VideoStatsResponse(BaseModel):
    """Comprehensive video-specific statistics response adhering to 8-section audit specification."""
    # Section 1: Video Information
    video_id: str = Field(..., description="Video unique identifier")
    file_name: str = Field(..., description="Source video filename")
    upload_date: Optional[str] = Field(None, description="ISO upload timestamp")
    duration_sec: Optional[float] = Field(None, description="Duration in seconds")
    file_size_bytes: Optional[int] = Field(None, description="Original file size in bytes")
    resolution: Optional[str] = Field(None, description="Resolution string (e.g. 640x360)")
    fps: Optional[float] = Field(None, description="Video framerate")
    total_frames: Optional[int] = Field(None, description="Total frame count in source video")
    frames_processed: Optional[int] = Field(None, description="Number of sampled frames processed")
    processing_duration_sec: Optional[float] = Field(None, description="End-to-end pipeline execution time in seconds")
    processing_status: Optional[str] = Field(None, description="Latest processing status")

    # Section 2: Detection Summary
    total_detections: int = Field(..., description="Total individual frame-level detection instances")
    unique_potholes_count: Optional[int] = Field(None, description="Unique ByteTrack tracked pothole instances")
    avg_confidence: Optional[float] = Field(None, description="Mean confidence score across all detections")
    avg_detections_per_frame: Optional[float] = Field(None, description="Average detections per processed frame")
    frames_with_detections: int = Field(default=0, description="Frames containing one or more pothole detections")
    frames_without_detections: int = Field(default=0, description="Frames with zero pothole detections")
    detection_density_pct: Optional[float] = Field(None, description="Percentage of frames with at least one detection")

    # Section 3: Confidence Distribution
    confidence_distribution: dict = Field(..., description="High, medium, and low confidence distribution metrics")

    # Section 4: Location Information
    location: Optional[dict] = Field(None, description="Assigned sector or monitoring location metadata")

    # Section 5: Operator Information
    operator: Optional[dict] = Field(None, description="Responsible municipal field operator details")

    # Section 6: Model & Inference Details
    model_details: dict = Field(..., description="Technical model and runtime inference configuration")

    # Section 7: Video Output & Files
    output_files: dict = Field(..., description="Annotated and original video artifact statuses and URLs")

    # Section 8: Detection Quality
    quality_metrics: dict = Field(..., description="Ground-truth based quality evaluation metrics or Not Evaluated status")

    model_config = ConfigDict(from_attributes=True)
