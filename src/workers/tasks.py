"""
Celery Task Definitions
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
import logging
from typing import Dict, Any, Optional

from .celery_app import celery_app
from .pipeline_runner import run_video_processing_pipeline
from .escalation_worker import run_escalation_check

logger = logging.getLogger(__name__)


@celery_app.task(
    bind=True,
    name="src.workers.tasks.task_process_video",
    max_retries=3,
    default_retry_delay=60,
)
def task_process_video(
    self,
    video_id: str,
    job_id: str,
    use_mock: bool = False,
    parameters: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Celery task orchestrating background video extraction, detection, tracking, and deduplication.
    """
    logger.info("Starting background processing for video %s (Job ID: %s)", video_id, job_id)
    try:
        result = run_video_processing_pipeline(
            video_id=video_id,
            job_id=job_id,
            use_mock=use_mock,
            parameters=parameters,
        )
        return result
    except Exception as exc:
        logger.exception("Task process_video encountered unhandled exception: %s", exc)
        # Bounded exponential retry if not max retries
        if self.request.retries < self.max_retries:
            delay = 60 * (2 ** self.request.retries)
            raise self.retry(exc=exc, countdown=delay)
        raise exc


@celery_app.task(name="src.workers.tasks.task_check_escalations")
def task_check_escalations() -> Dict[str, Any]:
    """
    Periodic task checking for complaints that breached the 24-hour acknowledgement SLA.
    """
    logger.info("Executing 24-hour grievance escalation check.")
    return run_escalation_check()
