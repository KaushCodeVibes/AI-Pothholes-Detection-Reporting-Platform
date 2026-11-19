"""
Candidate Duplicate Group Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class CandidateMemberSummary(BaseModel):
    """Summary of an observation belonging to a candidate duplicate cluster."""
    observation_id: str = Field(..., description="Unique observation ID")
    video_id: str = Field(..., description="Source video identifier")
    max_confidence: float = Field(..., description="Peak detection confidence")
    latitude: Optional[float] = Field(None, description="Vehicle observation latitude")
    longitude: Optional[float] = Field(None, description="Vehicle observation longitude")


class CandidateDuplicateGroupSummary(BaseModel):
    """Cluster of observations proposed as potential observations of the same defect."""
    group_id: str = Field(..., description="Candidate group identifier")
    member_count: int = Field(..., description="Number of grouped observations")
    is_cross_video: bool = Field(..., description="Whether cluster spans multiple video runs")
    centroid_latitude: float = Field(..., description="Centroid latitude of vehicle observations")
    centroid_longitude: float = Field(..., description="Centroid longitude of vehicle observations")
    max_pairwise_distance_m: float = Field(..., description="Maximum distance between any two observations in meters")
    match_confidence: str = Field(..., description="Clustering confidence tier (HIGH, MEDIUM, LOW)")
    match_reason: str = Field(..., description="Heuristic explanation for grouping")
    safety_disclaimer: str = Field(
        ..., description="Disclaimer regarding candidate duplicate status and vehicle GPS origin"
    )
    created_at: datetime = Field(..., description="Group creation timestamp")

    model_config = ConfigDict(from_attributes=True)


class CandidateDuplicateGroupDetail(CandidateDuplicateGroupSummary):
    """Detailed candidate duplicate cluster including member observation list."""
    members: List[CandidateMemberSummary] = Field(
        default_factory=list, description="Member observations in this spatial candidate cluster"
    )

    model_config = ConfigDict(from_attributes=True)
