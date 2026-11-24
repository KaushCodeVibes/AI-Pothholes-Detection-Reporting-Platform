"""
Background Processing Jobs Router
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
import threading
from typing import Optional, Tuple
import uuid
from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import FileResponse

from src.api.dependencies import get_repository, pagination_params
from src.api.exceptions import VideoNotFoundError, ConflictError, NotFoundError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.job import JobProcessRequest, JobResponse
from src.database.models import VideoProcessingJob, JobStatus
from src.database.repository import PotholeRepository
from src.workers.config import worker_settings
from src.workers.tasks import task_process_video

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Processing Jobs"])


def map_job_response(job: VideoProcessingJob) -> JobResponse:
    video_id_str = job.video.video_id if job.video else str(job.video_id)
    processed_frames = None
    total_frames = None
    detections_count = None
    latest_confidence = None
    latest_label = None
    preview_image_url = None
    annotated_video_url = None

    if job.parameters_json:
        try:
            params = json.loads(job.parameters_json)
            processed_frames = params.get("processed_frames")
            total_frames = params.get("total_frames")
            detections_count = params.get("detections_count")
            latest_confidence = params.get("latest_confidence")
            latest_label = params.get("latest_label")
        except Exception:
            pass

    # Preview URL if preview file exists
    preview_path = Path("data/processed/previews") / f"{job.job_id}_latest.jpg"
    if preview_path.is_file():
        preview_image_url = f"/api/v1/jobs/{job.job_id}/preview"

    # Annotated video URL if completed and file exists
    annotated_path = Path("data/processed/annotated") / f"{video_id_str}_annotated.mp4"
    if annotated_path.is_file():
        annotated_video_url = f"/api/v1/videos/{video_id_str}/annotated"

    return JobResponse(
        job_id=job.job_id,
        video_id=video_id_str,
        job_status=job.job_status,
        processing_stage=job.processing_stage,
        progress_percentage=job.progress_percentage,
        attempt_count=job.attempt_count,
        max_attempts=job.max_attempts,
        idempotency_key=job.idempotency_key,
        last_error_code=job.last_error_code,
        safe_error_message=job.safe_error_message,
        duration_sec=job.duration_sec,
        processed_frames=processed_frames,
        total_frames=total_frames,
        detections_count=detections_count,
        latest_confidence=latest_confidence,
        latest_label=latest_label,
        preview_image_url=preview_image_url,
        annotated_video_url=annotated_video_url,
        created_at=job.created_at,
        started_at=job.started_at,
        completed_at=job.completed_at,
    )


@router.post(
    "/videos/{video_id}/process",
    response_model=JobResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def trigger_video_processing(
    video_id: str,
    request: JobProcessRequest,
    async_exec: Optional[bool] = Query(None, description="Execute asynchronously in background thread"),
    force: bool = Query(False, description="Force re-run and supersede existing queued/stale jobs"),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Queue an asynchronous video processing job.
    Enforces idempotency and prevents concurrent processing for the same video.
    """
    video = repo.get_video_by_id(video_id)
    if not video:
        raise VideoNotFoundError(f"Video '{video_id}' not found.")

    # Guard against duplicate concurrent processing jobs
    active_job = repo.get_active_job_for_video(video.id)
    if active_job:
        is_stuck_queued = (
            active_job.job_status == "QUEUED"
            and active_job.created_at is not None
            and (datetime.utcnow() - active_job.created_at).total_seconds() > 30
        )
        if force or getattr(request, "force", False) or is_stuck_queued:
            logger.info("Superseding active/stale job %s for video %s", active_job.job_id, video_id)
            repo.update_job_status(
                active_job.job_id,
                status=JobStatus.FAILED,
                error_code="SUPERSEDED",
                error_msg="Superseded by user-initiated re-processing request",
            )
            repo.session.commit()
        else:
            raise ConflictError(
                f"An active processing job '{active_job.job_id}' is already {active_job.job_status} for video '{video_id}'."
            )

    if request.location_id:
        loc = repo.get_location_by_id(request.location_id)
        if not loc:
            raise NotFoundError(f"Monitoring location '{request.location_id}' not found.")
        video.location_id = request.location_id
        repo.session.flush()

    idempotency_key = f"process_{video_id}_{uuid.uuid4().hex[:8]}"
    params = request.model_dump()

    job = repo.create_job(
        video_db_id=video.id,
        idempotency_key=idempotency_key,
        parameters=params,
    )

    is_eager = getattr(worker_settings, "CELERY_TASK_ALWAYS_EAGER", False)
    if async_exec is False or (async_exec is None and is_eager):
        # Synchronous execution for test suites or eager execution
        task_process_video.apply(
            kwargs={
                "video_id": video_id,
                "job_id": job.job_id,
                "use_mock": request.use_mock,
                "parameters": params,
            }
        )

        repo.session.expire_all()
        updated_job = repo.get_job_by_id(job.job_id)
        return map_job_response(updated_job or job)
    else:
        def _run_in_bg():
            try:
                task_process_video.apply(
                    kwargs={
                        "video_id": video_id,
                        "job_id": job.job_id,
                        "use_mock": request.use_mock,
                        "parameters": params,
                    }
                )
            except Exception as e:
                logger.exception("Error executing background task_process_video: %s", e)

        thread = threading.Thread(target=_run_in_bg, daemon=True)
        thread.start()
        return map_job_response(job)


@router.get("/jobs", response_model=PaginatedResponse[JobResponse])
def list_jobs(
    video_id: Optional[str] = Query(None, description="Filter jobs by video ID"),
    job_status: Optional[str] = Query(None, description="Filter jobs by status"),
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List video processing jobs with pagination and optional filters.
    """
    limit, offset = pagination
    jobs, total = repo.list_jobs(video_id_str=video_id, status=job_status, limit=limit, offset=offset)
    items = [map_job_response(j) for j in jobs]
    return PaginatedResponse[JobResponse](items=items, total=total, limit=limit, offset=offset)


@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job_status(
    job_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve real-time status, execution stage, and progress of a background job.
    """
    job = repo.get_job_by_id(job_id)
    if not job:
        raise NotFoundError(f"Job '{job_id}' not found.")
    return map_job_response(job)


@router.get("/jobs/{job_id}/preview")
def get_job_preview_frame(
    job_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """Retrieve the latest annotated JPEG frame preview for an active or completed job."""
    job = repo.get_job_by_id(job_id)
    if not job:
        raise NotFoundError(f"Job '{job_id}' not found.")

    preview_file = Path("data/processed/previews") / f"{job_id}_latest.jpg"
    if not preview_file.is_file():
        raise NotFoundError(f"No preview frame available yet for job '{job_id}'.")

    return FileResponse(
        path=preview_file,
        media_type="image/jpeg",
        headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
    )
