"""
Detections Query Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Optional, Tuple
from fastapi import APIRouter, Depends, Query

from src.api.dependencies import get_repository, pagination_params
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.detection import DetectionResponse
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository

router = APIRouter(tags=["Detections"])


@router.get("/videos/{video_id}/detections", response_model=PaginatedResponse[DetectionResponse])
def list_video_detections(
    video_id: str,
    min_confidence: Optional[float] = Query(None, ge=0.0, le=1.0, description="Minimum confidence filter"),
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List bounding box detections on frames from a video, with optional confidence threshold.
    """
    limit, offset = pagination
    service = PipelineService(repo)
    items, total = service.get_detections_for_video(
        video_id=video_id, min_confidence=min_confidence, limit=limit, offset=offset
    )
    return PaginatedResponse[DetectionResponse](items=items, total=total, limit=limit, offset=offset)


@router.get("/detections/{detection_id}", response_model=DetectionResponse)
def get_detection(
    detection_id: int,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve details of an individual bounding box detection.
    """
    service = PipelineService(repo)
    return service.get_detection_detail(detection_id=detection_id)
