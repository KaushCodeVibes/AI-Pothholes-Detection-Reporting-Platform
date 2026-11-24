"""
Monitoring Locations Router
AI Pothole Detection & Government Escalation Platform — Stage C
"""
from typing import Optional, Tuple
from fastapi import APIRouter, Depends, Query, status

from src.api.dependencies import get_repository, pagination_params
from src.api.exceptions import NotFoundError, ConflictError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.location import (
    LocationCreate,
    LocationUpdate,
    LocationStats,
    LocationSummary,
    LocationDetail,
)
from src.api.schemas.complaint import ComplaintSummary
from src.api.routers.complaints import map_complaint_summary
from src.database.models import MonitoringLocation
from src.database.repository import PotholeRepository

router = APIRouter(prefix="/locations", tags=["Monitoring Locations"])


def map_location_summary(loc: MonitoringLocation, repo: PotholeRepository) -> LocationSummary:
    stats_data = repo.get_location_stats(loc.location_id)
    stats = LocationStats(**stats_data)
    return LocationSummary(
        id=loc.id,
        location_id=loc.location_id,
        name=loc.name,
        latitude=loc.latitude,
        longitude=loc.longitude,
        is_active=loc.is_active,
        assigned_operator_name=loc.assigned_operator_name,
        assigned_operator_id=loc.assigned_operator_id,
        assigned_operator_email=loc.assigned_operator_email,
        assigned_operator_phone=loc.assigned_operator_phone,
        jurisdiction=loc.jurisdiction,
        description=loc.description,
        created_at=loc.created_at,
        updated_at=loc.updated_at,
        stats=stats,
    )


def map_location_detail(loc: MonitoringLocation, repo: PotholeRepository) -> LocationDetail:
    stats_data = repo.get_location_stats(loc.location_id)
    stats = LocationStats(**stats_data)
    video_count = len(loc.videos) if loc.videos else 0
    return LocationDetail(
        id=loc.id,
        location_id=loc.location_id,
        name=loc.name,
        latitude=loc.latitude,
        longitude=loc.longitude,
        is_active=loc.is_active,
        assigned_operator_name=loc.assigned_operator_name,
        assigned_operator_id=loc.assigned_operator_id,
        assigned_operator_email=loc.assigned_operator_email,
        assigned_operator_phone=loc.assigned_operator_phone,
        jurisdiction=loc.jurisdiction,
        description=loc.description,
        created_at=loc.created_at,
        updated_at=loc.updated_at,
        stats=stats,
        video_count=video_count,
    )


@router.get("", response_model=PaginatedResponse[LocationSummary])
def list_locations(
    active_only: bool = Query(False, description="Filter for only active monitoring sectors"),
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List all predefined municipal monitoring locations with real-time complaint status.
    Returns empty list if no locations have been manually configured.
    """
    limit, offset = pagination
    locations, total = repo.list_locations(active_only=active_only, limit=limit, offset=offset)
    items = [map_location_summary(loc, repo) for loc in locations]
    return PaginatedResponse[LocationSummary](items=items, total=total, limit=limit, offset=offset)


@router.post("", response_model=LocationDetail, status_code=status.HTTP_201_CREATED)
def create_location(
    request: LocationCreate,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Manually create and persist a new predefined monitoring location.
    Enforces uniqueness on location_id.
    """
    existing = repo.get_location_by_id(request.location_id)
    if existing:
        raise ConflictError(f"Monitoring location with ID '{request.location_id}' already exists.")

    loc = repo.create_location(request.model_dump())
    return map_location_detail(loc, repo)


@router.get("/{location_id}", response_model=LocationDetail)
def get_location(
    location_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve comprehensive details, operator mapping, and complaint stats for a location.
    """
    loc = repo.get_location_by_id(location_id)
    if not loc:
        raise NotFoundError(f"Monitoring location '{location_id}' not found.")
    return map_location_detail(loc, repo)


@router.put("/{location_id}", response_model=LocationDetail)
def update_location(
    location_id: str,
    request: LocationUpdate,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Update predefined monitoring location attributes or assigned operator mapping.
    """
    loc = repo.update_location(location_id, request.model_dump(exclude_unset=True))
    if not loc:
        raise NotFoundError(f"Monitoring location '{location_id}' not found.")
    return map_location_detail(loc, repo)


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_location(
    location_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Remove a monitoring location from the database.
    Associated videos and complaints have their location_id set to NULL.
    """
    success = repo.delete_location(location_id)
    if not success:
        raise NotFoundError(f"Monitoring location '{location_id}' not found.")
    return None


@router.get("/{location_id}/stats", response_model=LocationStats)
def get_location_stats(
    location_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve live complaint counts and status tier (GREEN, ORANGE, RED) for a location.
    """
    loc = repo.get_location_by_id(location_id)
    if not loc:
        raise NotFoundError(f"Monitoring location '{location_id}' not found.")
    stats_data = repo.get_location_stats(location_id)
    return LocationStats(**stats_data)


@router.get("/{location_id}/complaints", response_model=PaginatedResponse[ComplaintSummary])
def list_location_complaints(
    location_id: str,
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List all complaints filed under a specific monitoring location jurisdiction.
    """
    loc = repo.get_location_by_id(location_id)
    if not loc:
        raise NotFoundError(f"Monitoring location '{location_id}' not found.")

    limit, offset = pagination
    complaints, total = repo.list_complaints_by_location(location_id, limit=limit, offset=offset)
    items = [map_complaint_summary(c) for c in complaints]
    return PaginatedResponse[ComplaintSummary](items=items, total=total, limit=limit, offset=offset)
