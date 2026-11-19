"""
Spatial Deduplication Module for AI Pothole Detection & Government Escalation Platform
"""
from .spatial import (
    haversine_distance_meters,
    CandidateDuplicateGroup,
    SpatialDeduplicator,
)

__all__ = [
    "haversine_distance_meters",
    "CandidateDuplicateGroup",
    "SpatialDeduplicator",
]
