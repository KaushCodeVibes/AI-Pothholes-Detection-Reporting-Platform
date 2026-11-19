"""
Tracking Query Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Tuple
from fastapi import APIRouter, Depends

from src.api.dependencies import get_repository, pagination_params
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.track import TrackResponse
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository

router = APIRouter(tags=["Tracking"])


@router.get("/videos/{video_id}/tracks", response_model=PaginatedResponse[TrackResponse])
def list_video_tracks(
    video_id: str,
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List multi-object tracklets synthesized within a specific video run.
    """
    limit, offset = pagination
    service = PipelineService(repo)
    items, total = service.get_tracks_for_video(video_id=video_id, limit=limit, offset=offset)
    return PaginatedResponse[TrackResponse](items=items, total=total, limit=limit, offset=offset)


@router.get("/tracks/{track_id}", response_model=TrackResponse)
def get_track(
    track_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve tracklet metadata by global track ID (e.g. 'cityRoad_track_1') or internal ID.
    """
    service = PipelineService(repo)
    return service.get_track_detail(track_identifier=track_id)
