"""
FastAPI Backend Configuration
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import os
from pathlib import Path
from typing import List, Set

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent


class APISettings:
    """Application and environment configuration settings."""

    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "AI Pothole Detection & Government Escalation Platform API"
    API_VERSION: str = "1.0.0"
    DEBUG: bool = os.environ.get("DEBUG", "false").lower() in ("true", "1", "yes")

    # CORS origins
    cors_env = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173")
    CORS_ORIGINS: List[str] = [orig.strip() for orig in cors_env.split(",") if orig.strip()]

    # Video Upload Constraints
    # 500 MB maximum file size by default
    MAX_UPLOAD_SIZE_BYTES: int = int(os.environ.get("MAX_UPLOAD_SIZE_BYTES", 500 * 1024 * 1024))
    ALLOWED_VIDEO_EXTENSIONS: Set[str] = {".mp4", ".avi", ".mov", ".mkv"}
    ALLOWED_VIDEO_MIMES: Set[str] = {
        "video/mp4",
        "video/x-msvideo",
        "video/avi",
        "video/quicktime",
        "video/x-matroska",
        "application/octet-stream",
    }

    # Storage Settings
    STORAGE_BACKEND: str = os.environ.get("STORAGE_BACKEND", "local")
    STORAGE_LOCAL_ROOT: Path = Path(
        os.environ.get("STORAGE_LOCAL_ROOT", PROJECT_ROOT / "data" / "storage")
    )


settings = APISettings()
