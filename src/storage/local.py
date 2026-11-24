"""
Local Filesystem Object Storage Implementation
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime, timezone
import io
import mimetypes
import os
from pathlib import Path
import shutil
from typing import BinaryIO, Optional, Dict, Any, Union
import logging

from .base import BaseObjectStorage, ObjectMetadata

logger = logging.getLogger(__name__)


class StorageSecurityError(Exception):
    """Raised when an unsafe path traversal attempt is detected."""
    pass


class LocalFilesystemStorage(BaseObjectStorage):
    """
    Object storage implementation using local filesystem directories.
    Designed for zero-dependency local development and testing.
    """

    def __init__(self, root_dir: Union[str, Path]):
        self.root_dir = Path(root_dir).resolve()
        self.root_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_key(self, key: str) -> Path:
        """
        Safely resolve a storage key into an absolute filesystem path.
        Strictly prohibits path traversal outside the storage root directory.
        """
        if not key or not key.strip():
            raise StorageSecurityError("Storage key cannot be empty.")

        # If key is an existing local file on the filesystem, permit direct read access
        if Path(key).is_file():
            return Path(key).resolve()

        # Reject absolute paths or explicit root references for non-existent paths
        if key.startswith("/") or key.startswith("\\") or Path(key).is_absolute():
            raise StorageSecurityError(f"Absolute paths not permitted in storage keys: {key}")

        normalized = key.replace("\\", "/").strip()
        parts = normalized.split("/")
        if ".." in parts or "." in parts:
            raise StorageSecurityError(f"Path traversal detected in key: {key}")

        target_path = (self.root_dir / normalized).resolve()

        # Check whether target_path stays strictly within self.root_dir
        try:
            target_path.relative_to(self.root_dir)
        except ValueError:
            raise StorageSecurityError(f"Target path {target_path} escapes storage root {self.root_dir}")

        return target_path

    def put_object(
        self,
        key: str,
        data: Union[bytes, BinaryIO],
        content_type: str = "application/octet-stream",
        metadata: Optional[Dict[str, str]] = None,
    ) -> str:
        target = self._resolve_key(key)
        target.parent.mkdir(parents=True, exist_ok=True)

        if isinstance(data, bytes):
            with open(target, "wb") as f:
                f.write(data)
        else:
            # Stream in chunks (64KB)
            with open(target, "wb") as f:
                shutil.copyfileobj(data, f, length=64 * 1024)

        logger.debug(f"Stored local object at {target} (key: {key})")
        return key

    def get_object(self, key: str) -> bytes:
        target = self._resolve_key(key)
        if not target.is_file():
            raise FileNotFoundError(f"Storage object not found: {key}")
        with open(target, "rb") as f:
            return f.read()

    def get_object_stream(self, key: str) -> BinaryIO:
        target = self._resolve_key(key)
        if not target.is_file():
            raise FileNotFoundError(f"Storage object not found: {key}")
        return open(target, "rb")

    def exists(self, key: str) -> bool:
        try:
            target = self._resolve_key(key)
            return target.is_file()
        except StorageSecurityError:
            return False

    def delete_object(self, key: str) -> bool:
        try:
            target = self._resolve_key(key)
            if target.is_file():
                target.unlink()
                # Clean up empty parent directories up to root_dir
                parent = target.parent
                while parent != self.root_dir and not any(parent.iterdir()):
                    parent.rmdir()
                    parent = parent.parent
                return True
            return True
        except Exception as e:
            logger.warning(f"Failed to delete object {key}: {e}")
            return False

    def get_metadata(self, key: str) -> Optional[ObjectMetadata]:
        target = self._resolve_key(key)
        if not target.is_file():
            return None

        stat = target.stat()
        guessed_type, _ = mimetypes.guess_type(str(target))
        content_type = guessed_type or "application/octet-stream"

        last_mod = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)

        return ObjectMetadata(
            key=key,
            size_bytes=stat.st_size,
            content_type=content_type,
            last_modified=last_mod,
        )

    def get_local_path(self, key: str) -> Optional[Path]:
        target = self._resolve_key(key)
        if target.is_file():
            return target
        return None

    def is_accessible(self) -> bool:
        try:
            if not self.root_dir.exists():
                return False
            # Check write permission
            test_file = self.root_dir / ".storage_healthcheck"
            test_file.touch()
            test_file.unlink()
            return True
        except Exception:
            return False
