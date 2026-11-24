"""
Videos Management Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from pathlib import Path
from typing import Optional, Tuple
from fastapi import APIRouter, Depends, UploadFile, File, Form, status
from fastapi.responses import FileResponse

from src.api.dependencies import get_repository, get_storage_service, pagination_params
from src.api.exceptions import NotFoundError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.video import VideoSummary, VideoDetail, VideoUploadResponse, VideoStatsResponse
from src.api.services.video_service import VideoService
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository
from src.storage.base import BaseObjectStorage

router = APIRouter(prefix="/videos", tags=["Videos"])


@router.post("", response_model=VideoUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_video(
    file: UploadFile = File(..., description="Dashcam video file (.mp4, .avi, .mov, .mkv)"),
    video_id: Optional[str] = Form(None, description="Optional custom video ID"),
    location_id: Optional[str] = Form(None, description="Associated predefined monitoring location ID"),
    repo: PotholeRepository = Depends(get_repository),
    storage: BaseObjectStorage = Depends(get_storage_service),
):
    """
    Stream and validate an uploaded dashcam video, inspect technical metadata,
    store in object storage, and register in database.
    """
    if location_id:
        loc = repo.get_location_by_id(location_id)
        if not loc:
            raise NotFoundError(f"Monitoring location '{location_id}' not found.")

    service = VideoService(repo, storage)
    return await service.upload_and_register_video(file=file, custom_video_id=video_id, location_id=location_id)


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


@router.get("/{video_id}/stats", response_model=VideoStatsResponse)
def get_video_stats(
    video_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve comprehensive empirical statistics, detection summary, confidence
    distribution, location, operator, and model details for a specific video.
    """
    stats = repo.get_video_stats(video_id)
    if not stats:
        raise NotFoundError(f"Video '{video_id}' not found.")
    return stats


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


@router.get("/{video_id}/annotated")
def get_annotated_video(
    video_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve or stream the final annotated video with actual YOLO bounding boxes,
    class labels, and confidence overlays for in-app playback and download.
    """
    video = repo.get_video_by_id(video_id)
    if not video:
        raise NotFoundError(f"Video '{video_id}' not found.")

    annotated_path = Path("data/processed/annotated") / f"{video_id}_annotated.mp4"
    if not annotated_path.is_file():
        raise NotFoundError(
            f"No annotated video available yet for '{video_id}'. Process the video to generate annotations."
        )

    return FileResponse(
        path=annotated_path,
        media_type="video/mp4",
        filename=f"{video_id}_annotated.mp4",
        headers={"Accept-Ranges": "bytes"},
    )


@router.get("/{video_id}/stream")
def stream_original_video(
    video_id: str,
    repo: PotholeRepository = Depends(get_repository),
    storage: BaseObjectStorage = Depends(get_storage_service),
):
    """
    Stream the original uploaded dashcam video for in-app comparison.
    """
    video = repo.get_video_by_id(video_id)
    if not video:
        raise NotFoundError(f"Video '{video_id}' not found.")

    file_path = Path(video.file_path)
    if file_path.is_file():
        return FileResponse(
            path=file_path,
            media_type="video/mp4",
            filename=video.file_name,
            headers={"Accept-Ranges": "bytes"},
        )

    try:
        if hasattr(storage, "get_local_path"):
            local_path = storage.get_local_path(video.file_path)
        else:
            local_path = storage.get_object_path(video.file_path)
        if Path(local_path).is_file():
            return FileResponse(
                path=Path(local_path),
                media_type="video/mp4",
                filename=video.file_name,
                headers={"Accept-Ranges": "bytes"},
            )
    except Exception:
        pass

    raise NotFoundError(f"Original video artifact for '{video_id}' not found on storage.")
