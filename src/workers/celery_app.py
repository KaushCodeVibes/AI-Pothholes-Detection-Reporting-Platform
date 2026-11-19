"""
Celery Application Initialization
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
import logging
from celery import Celery

from .config import worker_settings

logger = logging.getLogger(__name__)

celery_app = Celery(
    "pothole_platform_worker",
    broker=worker_settings.CELERY_BROKER_URL,
    backend=worker_settings.CELERY_RESULT_BACKEND,
    include=["src.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_always_eager=worker_settings.CELERY_TASK_ALWAYS_EAGER,
    task_eager_propagates=True,
    worker_concurrency=worker_settings.WORKER_CONCURRENCY,
    task_time_limit=worker_settings.TASK_TIME_LIMIT,
    task_soft_time_limit=worker_settings.TASK_SOFT_TIME_LIMIT,
    worker_prefetch_multiplier=1,
)

logger.info(
    "Celery initialized (Eager: %s, Broker: %s)",
    worker_settings.CELERY_TASK_ALWAYS_EAGER,
    worker_settings.CELERY_BROKER_URL,
)
