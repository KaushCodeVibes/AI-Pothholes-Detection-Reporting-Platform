"""
Video Upload & Lifecycle Service
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import io
import logging
import os
from pathlib import Path
import re
import tempfile
from typing import Dict, Any, Optional
import uuid
from fastapi import UploadFile

from src.api.config import settings
from src.api.exceptions import (
    InvalidVideoFileError,
    PayloadTooLargeError,
    PathTraversalError,
    VideoNotFoundError,
    StorageError,
)
from src.api.schemas.video import VideoUploadResponse
from src.database.repository import PotholeRepository
from src.storage.base import BaseObjectStorage
from src.video.extractor import VideoFrameExtractor

logger = logging.getLogger(__name__)


def sanitize_filename(filename: str) -> str:
    """
    Sanitize an uploaded filename to prevent path traversal and shell injection.
    """
    if not filename:
        raise InvalidVideoFileError("Filename cannot be empty.")

    # Reject explicit path traversal tokens
    if ".." in filename or "/" in filename or "\\" in filename or "\x00" in filename:
        raise PathTraversalError("Path traversal or illegal path characters detected in filename.")

    # Remove unsafe characters, keep alphanumeric, dots, underscores, dashes
    clean_name = re.sub(r"[^a-zA-Z0-9._-]", "_", filename).strip("._-")
    if not clean_name:
        clean_name = f"video_{uuid.uuid4().hex[:8]}"

    return clean_name


def verify_video_magic_bytes(header_bytes: bytes, ext: str) -> bool:
    """
    Inspect the initial bytes of a file to verify it matches expected video signatures.
    """
    if len(header_bytes) < 8:
        return False

    ext = ext.lower()
    if ext in (".mp4", ".mov"):
        # Typically has 'ftyp' in bytes 4..12 or begins with zero bytes
        if b"ftyp" in header_bytes[:16] or b"moov" in header_bytes[:16]:
            return True
        # Some MP4s start with \x00\x00\x00
        if header_bytes.startswith(b"\x00\x00\x00"):
            return True
        return False
    elif ext == ".avi":
        # Starts with RIFF and bytes 8..12 are AVI
        return header_bytes.startswith(b"RIFF") and b"AVI " in header_bytes[:16]
    elif ext == ".mkv":
        # Matroska EBML signature
        return header_bytes.startswith(b"\x1a\x45\xdf\xa3")

    # Fallback if unknown container
    return True


class VideoService:
    """Service orchestrating safe video upload, validation, persistence and deletion."""

    def __init__(self, repo: PotholeRepository, storage: BaseObjectStorage):
        self.repo = repo
        self.storage = storage

    async def upload_and_register_video(
        self,
        file: UploadFile,
        custom_video_id: Optional[str] = None,
        location_id: Optional[str] = None,
    ) -> VideoUploadResponse:
        """
        Stream, validate, store, and register an uploaded video file.
        Ensures atomic-like cleanup if storage or database operations fail.
        """
        raw_filename = file.filename or "upload.mp4"
        sanitized_name = sanitize_filename(raw_filename)
        ext = Path(sanitized_name).suffix.lower()

        # 1. Extension validation
        if ext not in settings.ALLOWED_VIDEO_EXTENSIONS:
            raise InvalidVideoFileError(
                f"Unsupported video file extension '{ext}'. "
                f"Allowed formats: {sorted(settings.ALLOWED_VIDEO_EXTENSIONS)}"
            )

        # 2. MIME type validation
        content_type = (file.content_type or "application/octet-stream").lower()
        if content_type not in settings.ALLOWED_VIDEO_MIMES and not content_type.startswith("video/"):
            raise InvalidVideoFileError(
                f"Unsupported content type '{content_type}'. Must be a valid video stream."
            )

        # 3. Generate unique ID & storage key
        video_id = custom_video_id or f"vid_{uuid.uuid4().hex[:12]}"
        existing_video = self.repo.get_video_by_id(video_id)
        if existing_video:
            raise InvalidVideoFileError(f"Video ID '{video_id}' already exists in database.")

        storage_key = f"videos/{video_id}/{sanitized_name}"

        # 4. Stream upload with size enforcement and magic bytes check
        chunk_size = 1024 * 1024  # 1 MB chunks
        total_bytes = 0
        header_checked = False
        header_buffer = bytearray()

        # We will stream to a temporary spooled file or temp disk file to inspect with OpenCV
        temp_file = tempfile.NamedTemporaryFile(suffix=ext, delete=False)
        temp_path = Path(temp_file.name)

        try:
            while True:
                chunk = await file.read(chunk_size)
                if not chunk:
                    break

                total_bytes += len(chunk)
                if total_bytes > settings.MAX_UPLOAD_SIZE_BYTES:
                    raise PayloadTooLargeError(
                        f"Video file exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_BYTES / (1024 * 1024):.1f} MB."
                    )

                # Capture header bytes for signature check
                if not header_checked:
                    header_buffer.extend(chunk[:32])
                    if len(header_buffer) >= 16:
                        if not verify_video_magic_bytes(bytes(header_buffer), ext):
                            raise InvalidVideoFileError(
                                "File content signature does not match expected video container format."
                            )
                        header_checked = True

                temp_file.write(chunk)

            temp_file.flush()
            temp_file.close()

            if total_bytes == 0:
                raise InvalidVideoFileError("Uploaded video file is empty.")

            # 5. Inspect video with OpenCV to verify decodability
            try:
                meta = VideoFrameExtractor.inspect_video(temp_path)
            except Exception as e:
                logger.warning(f"Video inspection failed for uploaded file {sanitized_name}: {e}")
                raise InvalidVideoFileError(
                    f"Uploaded file cannot be decoded as a valid video stream: {e}"
                )

            # 6. Upload to Object Storage
            with open(temp_path, "rb") as stream_to_store:
                self.storage.put_object(
                    key=storage_key,
                    data=stream_to_store,
                    content_type=content_type,
                    metadata={"video_id": video_id, "original_filename": sanitized_name},
                )

            # 7. Persist video metadata in database
            try:
                video_db_meta = {
                    "video_id": video_id,
                    "file_name": sanitized_name,
                    "file_path": storage_key,
                    "file_size_bytes": total_bytes,
                    "width": meta.width,
                    "height": meta.height,
                    "fps": meta.fps,
                    "total_frames": meta.total_frames,
                    "duration_sec": meta.duration_sec,
                    "fourcc": meta.fourcc,
                    "location_id": location_id,
                }
                self.repo.create_or_update_video(video_db_meta)
            except Exception as db_err:
                # Cleanup uploaded storage object to prevent orphan artifacts
                logger.error(f"Database write failed for video {video_id}, rolling back storage: {db_err}")
                self.storage.delete_object(storage_key)
                raise StorageError(f"Database registration failed: {db_err}")

            return VideoUploadResponse(
                video_id=video_id,
                file_name=sanitized_name,
                storage_key=storage_key,
                file_size_bytes=total_bytes,
                duration_sec=meta.duration_sec,
                fps=meta.fps,
                resolution=f"{meta.width}x{meta.height}",
                location_id=location_id,
                message="Video uploaded and registered successfully.",
            )

        finally:
            if temp_path.exists():
                try:
                    temp_path.unlink()
                except Exception:
                    pass

    def delete_video(self, video_id: str) -> bool:
        """
        Delete a video from object storage and database with cascade handling.
        """
        video = self.repo.get_video_by_id(video_id)
        if not video:
            raise VideoNotFoundError(f"Video '{video_id}' not found.")

        storage_key = video.file_path
        # Remove from storage
        self.storage.delete_object(storage_key)

        # Delete database record (cascades delete on frames, detections, tracks, observations)
        deleted = self.repo.delete_video(video_id)
        return deleted
