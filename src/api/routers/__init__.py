"""
API Routers Package Interface
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from .health import router as health_router
from .videos import router as videos_router
from .frames import router as frames_router
from .detections import router as detections_router
from .tracks import router as tracks_router
from .observations import router as observations_router
from .duplicates import router as duplicates_router
from .jobs import router as jobs_router
from .complaints import router as complaints_router
from .escalations import router as escalations_router
from .locations import router as locations_router
from .operators import router as operators_router
from .database import router as database_router

__all__ = [
    "health_router",
    "videos_router",
    "frames_router",
    "detections_router",
    "tracks_router",
    "observations_router",
    "duplicates_router",
    "jobs_router",
    "complaints_router",
    "escalations_router",
    "locations_router",
    "operators_router",
    "database_router",
]
