"""
Database Management & System Overview Router
AI Pothole Detection & Government Escalation Platform — Phase 8
"""
from fastapi import APIRouter, Depends

from src.api.dependencies import get_repository
from src.api.schemas.operator import DatabaseOverviewResponse
from src.database.repository import PotholeRepository

router = APIRouter(prefix="/database", tags=["Database Management"])


@router.get("/overview", response_model=DatabaseOverviewResponse)
def get_database_overview(
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve real database entity counts for the Database Management dashboard.
    """
    overview = repo.get_database_overview()
    return DatabaseOverviewResponse(**overview)
