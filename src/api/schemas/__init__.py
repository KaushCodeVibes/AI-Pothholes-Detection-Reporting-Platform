"""
Pydantic Schemas Package Interface
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from .common import (
    ErrorResponse,
    PaginatedResponse,
    HealthLiveResponse,
    HealthReadyResponse,
    DatabaseHealth,
    StorageHealth,
)
from .video import VideoSummary, VideoDetail, VideoUploadResponse
from .frame import FrameGPSInfo, FrameSummary, FrameDetail
from .detection import BoundingBox, DetectionResponse
from .track import TrackResponse
from .observation import (
    VehicleObservationLocation,
    ObservationSummary,
    ObservationDetail,
)
from .duplicate import (
    CandidateMemberSummary,
    CandidateDuplicateGroupSummary,
    CandidateDuplicateGroupDetail,
)

__all__ = [
    "ErrorResponse",
    "PaginatedResponse",
    "HealthLiveResponse",
    "HealthReadyResponse",
    "DatabaseHealth",
    "StorageHealth",
    "VideoSummary",
    "VideoDetail",
    "VideoUploadResponse",
    "FrameGPSInfo",
    "FrameSummary",
    "FrameDetail",
    "BoundingBox",
    "DetectionResponse",
    "TrackResponse",
    "VehicleObservationLocation",
    "ObservationSummary",
    "ObservationDetail",
    "CandidateMemberSummary",
    "CandidateDuplicateGroupSummary",
    "CandidateDuplicateGroupDetail",
]
