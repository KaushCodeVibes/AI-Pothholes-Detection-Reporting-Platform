"""
Object Storage Factory
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import os
from pathlib import Path
from typing import Optional

from .base import BaseObjectStorage
from .local import LocalFilesystemStorage
from .s3 import S3CompatibleStorage

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent


_override_storage: Optional[BaseObjectStorage] = None


def set_override_storage(storage: Optional[BaseObjectStorage]) -> None:
    """Set global storage override for tests or custom environments."""
    global _override_storage
    _override_storage = storage


def get_storage(
    backend: Optional[str] = None,
    local_root: Optional[Path] = None,
    s3_bucket: Optional[str] = None,
    s3_endpoint: Optional[str] = None,
    s3_access_key: Optional[str] = None,
    s3_secret_key: Optional[str] = None,
    s3_region: Optional[str] = None,
) -> BaseObjectStorage:
    """
    Construct and return configured object storage adapter based on environment
    or explicit parameters.
    """
    global _override_storage
    if _override_storage is not None and backend is None and local_root is None:
        return _override_storage
    selected_backend = (backend or os.environ.get("STORAGE_BACKEND", "local")).lower()

    if selected_backend == "s3":
        bucket = s3_bucket or os.environ.get("STORAGE_S3_BUCKET", "pothole-videos")
        endpoint = s3_endpoint or os.environ.get("STORAGE_S3_ENDPOINT_URL")
        access_key = s3_access_key or os.environ.get("STORAGE_S3_ACCESS_KEY")
        secret_key = s3_secret_key or os.environ.get("STORAGE_S3_SECRET_KEY")
        region = s3_region or os.environ.get("STORAGE_S3_REGION", "us-east-1")

        return S3CompatibleStorage(
            bucket_name=bucket,
            endpoint_url=endpoint,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name=region,
        )

    # Default to LocalFilesystemStorage
    root = local_root or Path(os.environ.get("STORAGE_LOCAL_ROOT", PROJECT_ROOT / "data" / "storage"))
    return LocalFilesystemStorage(root_dir=root)
