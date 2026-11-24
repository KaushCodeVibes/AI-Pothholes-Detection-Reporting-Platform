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


@router.get("/health", response_model=HealthReadyResponse)
def general_health(
    response: Response,
    repo: PotholeRepository = Depends(get_repository),
    storage: BaseObjectStorage = Depends(get_storage_service),
):
    """Alias for /health/ready to support standard health check paths."""
    return readiness_probe(response, repo, storage)


@router.get("/health/model")
def model_status():
    """
    Runtime status of the integrated YOLO detection model.
    Queries the authoritative ProductionModelProfile dynamically.
    """
    from src.detection.config import (
        PHASE2_BASELINE_PROFILE,
        verify_model_weights_integrity,
    )

    weights_ok = False
    err_msg = None
    try:
        weights_ok = verify_model_weights_integrity(PHASE2_BASELINE_PROFILE, verify_hash=False)
    except Exception as e:
        err_msg = str(e)

    return {
        "model_id": PHASE2_BASELINE_PROFILE.model_id,
        "status": "ACTIVE" if weights_ok else "UNAVAILABLE",
        "architecture": "YOLO26s (Custom Trained)",
        "weights_path": str(PHASE2_BASELINE_PROFILE.weights_path),
        "weights_available": weights_ok,
        "conf_threshold": PHASE2_BASELINE_PROFILE.conf_threshold,
        "iou_threshold": PHASE2_BASELINE_PROFILE.iou_threshold,
        "image_size": PHASE2_BASELINE_PROFILE.image_size,
        "device": PHASE2_BASELINE_PROFILE.device,
        "classes": PHASE2_BASELINE_PROFILE.class_mapping,
        "error": err_msg,
    }
