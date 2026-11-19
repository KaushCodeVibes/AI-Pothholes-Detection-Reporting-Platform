"""
Background Processing Jobs Router
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from typing import Optional, Tuple
import uuid
from fastapi import APIRouter, Depends, Query, status

from src.api.dependencies import get_repository, pagination_params
from src.api.exceptions import VideoNotFoundError, ConflictError, NotFoundError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.job import JobProcessRequest, JobResponse
from src.database.models import VideoProcessingJob
from src.database.repository import PotholeRepository
from src.workers.tasks import task_process_video

router = APIRouter(tags=["Processing Jobs"])


def map_job_response(job: VideoProcessingJob) -> JobResponse:
    video_id_str = job.video.video_id if job.video else str(job.video_id)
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
        raise ConflictError(
            f"An active processing job '{active_job.job_id}' is already {active_job.job_status} for video '{video_id}'."
        )

    idempotency_key = f"process_{video_id}_{uuid.uuid4().hex[:8]}"
    params = request.model_dump()

    job = repo.create_job(
        video_db_id=video.id,
        idempotency_key=idempotency_key,
        parameters=params,
    )

    # Dispatch to Celery worker (or runs eagerly in test/local dev)
    task_process_video.delay(
        video_id=video_id,
        job_id=job.job_id,
        use_mock=request.use_mock,
        parameters=params,
    )

    # Refresh session state in case eager execution committed updates
    repo.session.expire_all()
    updated_job = repo.get_job_by_id(job.job_id)
    return map_job_response(updated_job or job)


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
