"""
Health & Readiness Probes Router
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Response, status

from src.api.dependencies import get_repository, get_storage_service
from src.api.schemas.common import (
    HealthLiveResponse,
    HealthReadyResponse,
    DatabaseHealth,
    StorageHealth,
)
from src.database.repository import PotholeRepository
from src.storage.base import BaseObjectStorage

router = APIRouter(tags=["Health"])


@router.get("/health/live", response_model=HealthLiveResponse)
def liveness_probe():
    """
    Kubernetes/container liveness probe verifying the API process is alive.
    """
    return HealthLiveResponse(status="alive", timestamp=datetime.now(timezone.utc))


@router.get("/health/ready", response_model=HealthReadyResponse)
def readiness_probe(
    response: Response,
    repo: PotholeRepository = Depends(get_repository),
    storage: BaseObjectStorage = Depends(get_storage_service),
):
    """
    Subsystem readiness probe checking database connectivity and object storage access.
    """
    db_health_info = repo.check_db_health()
    storage_accessible = storage.is_accessible()
    storage_backend_name = getattr(storage, "backend_name", storage.__class__.__name__)

    db_health = DatabaseHealth(
        connected=db_health_info["connected"],
        dialect=db_health_info["dialect"],
        postgis_available=db_health_info["postgis_available"],
        error=db_health_info.get("error"),
    )

    storage_health = StorageHealth(
        backend=storage_backend_name,
        accessible=storage_accessible,
    )

    is_ready = db_health.connected and storage_accessible
    overall_status = "ready" if is_ready else "degraded"

    if not is_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return HealthReadyResponse(
        status=overall_status,
        database=db_health,
        storage=storage_health,
        timestamp=datetime.now(timezone.utc),
    )
