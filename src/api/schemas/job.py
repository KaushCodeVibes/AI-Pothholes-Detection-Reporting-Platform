"""
Video Processing Job Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, ConfigDict, Field


class JobProcessRequest(BaseModel):
    """Parameters for initiating a background video processing run."""
    use_mock: bool = Field(default=False, description="Use MockDetector instead of requiring custom YOLO weights")
    sampling_interval_sec: Optional[float] = Field(None, ge=0.1, le=10.0, description="Frame sampling interval in seconds")
    gps_track_path: Optional[str] = Field(None, description="Path to accompanying GPX or CSV track file")


class JobResponse(BaseModel):
    """Status and telemetry for a background video processing job."""
    job_id: str = Field(..., description="Unique processing job identifier")
    video_id: str = Field(..., description="Target source video ID")
    job_status: str = Field(..., description="Current job status (QUEUED, PROCESSING, COMPLETED, FAILED, WAITING_FOR_MODEL)")
    processing_stage: str = Field(..., description="Active processing stage")
    progress_percentage: float = Field(..., description="Completion percentage [0.0 - 100.0]")
    attempt_count: int = Field(..., description="Number of execution attempts")
    max_attempts: int = Field(..., description="Maximum allowed attempts")
    idempotency_key: str = Field(..., description="Unique idempotency key preventing duplicate jobs")
    last_error_code: Optional[str] = Field(None, description="Machine-readable error code if failed")
    safe_error_message: Optional[str] = Field(None, description="Sanitized error description")
    duration_sec: Optional[float] = Field(None, description="Total pipeline execution duration in seconds")
    created_at: datetime = Field(..., description="Job creation timestamp")
    started_at: Optional[datetime] = Field(None, description="Job execution start timestamp")
    completed_at: Optional[datetime] = Field(None, description="Job completion timestamp")

    model_config = ConfigDict(from_attributes=True)
