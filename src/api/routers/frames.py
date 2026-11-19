"""
Frames Query Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Tuple
from fastapi import APIRouter, Depends

from src.api.dependencies import get_repository, pagination_params
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.frame import FrameSummary, FrameDetail
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository

router = APIRouter(tags=["Frames"])


@router.get("/videos/{video_id}/frames", response_model=PaginatedResponse[FrameSummary])
def list_video_frames(
    video_id: str,
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List extracted frames for a specific video in chronological order with GPS telemetry.
    """
    limit, offset = pagination
    service = PipelineService(repo)
    items, total = service.get_frames_for_video(video_id=video_id, limit=limit, offset=offset)
    return PaginatedResponse[FrameSummary](items=items, total=total, limit=limit, offset=offset)


@router.get("/frames/{frame_id}", response_model=FrameDetail)
def get_frame(
    frame_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve full details of an individual frame including GPS fix and detection count.
    """
    service = PipelineService(repo)
    return service.get_frame_detail(frame_id=frame_id)
