"""
Observations Query Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Optional, Tuple
from fastapi import APIRouter, Depends, Query

from src.api.dependencies import get_repository, pagination_params
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.observation import ObservationSummary, ObservationDetail
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository

router = APIRouter(prefix="/observations", tags=["Observations"])


@router.get("", response_model=PaginatedResponse[ObservationSummary])
def list_observations(
    video_id: Optional[str] = Query(None, description="Filter by source video ID"),
    min_confidence: Optional[float] = Query(None, ge=0.0, le=1.0, description="Minimum confidence filter"),
    has_gps: Optional[bool] = Query(None, description="Filter by whether vehicle GPS is present"),
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List consolidated track-level pothole observations with vehicle observation telemetry.
    
    LOCATION GOVERNANCE RULE:
    Vehicle GPS coordinates represent vehicle positions, NOT exact road defect positions.
    """
    limit, offset = pagination
    service = PipelineService(repo)
    items, total = service.get_observations_page(
        video_id=video_id,
        min_confidence=min_confidence,
        has_gps=has_gps,
        limit=limit,
        offset=offset,
    )
    return PaginatedResponse[ObservationSummary](items=items, total=total, limit=limit, offset=offset)


@router.get("/{observation_id}", response_model=ObservationDetail)
def get_observation(
    observation_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve full observation details including best bbox, frame references,
    duplicate cluster memberships, and legal/safety governance disclaimer.
    """
    service = PipelineService(repo)
    return service.get_observation_detail(observation_id=observation_id)
