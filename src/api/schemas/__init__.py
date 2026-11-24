"""
Pydantic Schemas Package Interface
AI Pothole Detection & Government Escalation Platform — Phase 7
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
from .job import JobProcessRequest, JobResponse
from .complaint import (
    ComplaintCreateRequest,
    ComplaintApproveRequest,
    ComplaintRejectRequest,
    ComplaintAcknowledgeRequest,
    ComplaintSummary,
    ComplaintDetail,
    ComplaintAuditLogResponse,
)
from .escalation import EscalationEventResponse, EscalationCheckResult
from .location import (
    LocationBase,
    LocationCreate,
    LocationUpdate,
    LocationStats,
    LocationSummary,
    LocationDetail,
)
from .operator import (
    OperatorBase,
    OperatorCreate,
    OperatorUpdate,
    OperatorResponse,
    SeniorOperatorUpdate,
    DatabaseOverviewResponse,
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
    "JobProcessRequest",
    "JobResponse",
    "ComplaintCreateRequest",
    "ComplaintApproveRequest",
    "ComplaintRejectRequest",
    "ComplaintAcknowledgeRequest",
    "ComplaintSummary",
    "ComplaintDetail",
    "ComplaintAuditLogResponse",
    "EscalationEventResponse",
    "EscalationCheckResult",
]
