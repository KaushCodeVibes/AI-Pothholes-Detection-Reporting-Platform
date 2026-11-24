"""
Background Worker & Task Queue Configuration
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent


class WorkerSettings:
    """Configuration for Celery, Redis broker, and background execution."""

    # Celery / Redis settings
    CELERY_BROKER_URL: str = os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND: str = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/0")
    
    # Eager mode for local development and testing without running Redis
    # Defaults to True on local dev environment unless explicitly set to false
    CELERY_TASK_ALWAYS_EAGER: bool = os.environ.get("CELERY_TASK_ALWAYS_EAGER", "true").lower() in ("true", "1", "yes")

    WORKER_CONCURRENCY: int = int(os.environ.get("WORKER_CONCURRENCY", 2))
    TASK_TIME_LIMIT: int = int(os.environ.get("TASK_TIME_LIMIT", 1800))  # 30 minutes
    TASK_SOFT_TIME_LIMIT: int = int(os.environ.get("TASK_SOFT_TIME_LIMIT", 1500))  # 25 minutes

    # YOLO weights and operating thresholds - optimized for maximum pothole recall
    YOLO_WEIGHTS_PATH: Path = Path(os.environ.get("YOLO_WEIGHTS_PATH", PROJECT_ROOT / "weights" / "best.pt"))
    YOLO_CONF_THRESHOLD: float = float(os.environ.get("YOLO_CONF_THRESHOLD", 0.25))
    YOLO_IOU_THRESHOLD: float = float(os.environ.get("YOLO_IOU_THRESHOLD", 0.45))
    YOLO_DEVICE: str = os.environ.get("YOLO_DEVICE", "cpu")

    # Escalation deadline default (24 hours)
    ESCALATION_TIMEOUT_HOURS: int = int(os.environ.get("ESCALATION_TIMEOUT_HOURS", 24))

    # Video extraction defaults
    SAMPLING_INTERVAL_SEC: float = float(os.environ.get("SAMPLING_INTERVAL_SEC", 1.0))
    PROCESSED_DATA_DIR: Path = Path(os.environ.get("PROCESSED_DATA_DIR", PROJECT_ROOT / "data" / "processed"))


worker_settings = WorkerSettings()
