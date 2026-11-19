"""
Database Module for AI Pothole Detection & Government Escalation Platform
"""
from .models import (
    Base,
    Video,
    Frame,
    FrameGPS,
    DetectionRecord,
    Track,
    Observation,
    CandidateDuplicateGroup,
    CandidateDuplicateMember,
)
from .types import SpatialPoint, format_point_wkt
from .config import (
    get_database_url,
    create_db_engine,
    get_session_factory,
    get_db_session,
)
from .repository import PotholeRepository
from .importer import PotholeDataImporter

__all__ = [
    "Base",
    "Video",
    "Frame",
    "FrameGPS",
    "DetectionRecord",
    "Track",
    "Observation",
    "CandidateDuplicateGroup",
    "CandidateDuplicateMember",
    "SpatialPoint",
    "format_point_wkt",
    "get_database_url",
    "create_db_engine",
    "get_session_factory",
    "get_db_session",
    "PotholeRepository",
    "PotholeDataImporter",
]
