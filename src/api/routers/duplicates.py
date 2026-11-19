"""
Spatial Candidate Duplicate Groups Query Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Tuple
from fastapi import APIRouter, Depends

from src.api.dependencies import get_repository, pagination_params
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.duplicate import (
    CandidateDuplicateGroupSummary,
    CandidateDuplicateGroupDetail,
)
from src.api.services.pipeline_service import PipelineService
from src.database.repository import PotholeRepository

router = APIRouter(prefix="/duplicate-groups", tags=["Spatial Deduplication"])


@router.get("", response_model=PaginatedResponse[CandidateDuplicateGroupSummary])
def list_duplicate_groups(
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List candidate duplicate defect clusters identified through geospatial proximity.
    
    SAFETY RULE:
    Groups represent candidate spatial clusters based on vehicle GPS proximity.
    Exact physical defect identity is unverified without camera calibration or ground survey.
    """
    limit, offset = pagination
    service = PipelineService(repo)
    items, total = service.get_duplicate_groups_page(limit=limit, offset=offset)
    return PaginatedResponse[CandidateDuplicateGroupSummary](
        items=items, total=total, limit=limit, offset=offset
    )


@router.get("/{group_id}", response_model=CandidateDuplicateGroupDetail)
def get_duplicate_group(
    group_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve candidate duplicate cluster details along with all grouped observation members.
    """
    service = PipelineService(repo)
    return service.get_duplicate_group_detail(group_id=group_id)
