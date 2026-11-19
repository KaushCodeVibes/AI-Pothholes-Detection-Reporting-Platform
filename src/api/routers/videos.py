"""
Videos Management Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Optional, Tuple
from fastapi import APIRouter, Depends, UploadFile, File, Form, status

from src.api.dependencies import get_repository, get_storage_service, pagination_params
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.video import VideoSummary, VideoDetail, VideoUploadResponse
from src.api.services.video_service import VideoService
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository
from src.storage.base import BaseObjectStorage

router = APIRouter(prefix="/videos", tags=["Videos"])


@router.post("", response_model=VideoUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_video(
    file: UploadFile = File(..., description="Dashcam video file (.mp4, .avi, .mov, .mkv)"),
    video_id: Optional[str] = Form(None, description="Optional custom video ID"),
    repo: PotholeRepository = Depends(get_repository),
    storage: BaseObjectStorage = Depends(get_storage_service),
):
    """
    Stream and validate an uploaded dashcam video, inspect technical metadata,
    store in object storage, and register in database.
    """
    service = VideoService(repo, storage)
    return await service.upload_and_register_video(file=file, custom_video_id=video_id)


@router.get("", response_model=PaginatedResponse[VideoSummary])
def list_videos(
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List registered source videos with pagination.
    """
    limit, offset = pagination
    service = PipelineService(repo)
    items, total = service.get_videos_page(limit=limit, offset=offset)
    return PaginatedResponse[VideoSummary](items=items, total=total, limit=limit, offset=offset)


@router.get("/{video_id}", response_model=VideoDetail)
def get_video(
    video_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve comprehensive details, storage location, and pipeline counts for a video.
    """
    service = PipelineService(repo)
    return service.get_video_detail(video_id)


@router.delete("/{video_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_video(
    video_id: str,
    repo: PotholeRepository = Depends(get_repository),
    storage: BaseObjectStorage = Depends(get_storage_service),
):
    """
    Controlled deletion of a video: removes object storage artifact and cascades
    deletion across child frames, detections, tracks, and observations in the database.
    """
    service = VideoService(repo, storage)
    service.delete_video(video_id)
    return None
