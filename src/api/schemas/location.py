"""
Monitoring Location Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Stage C
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class LocationBase(BaseModel):
    """Core attributes defining a predefined municipal monitoring location."""
    location_id: str = Field(..., min_length=2, max_length=64, description="Unique location identifier")
    name: str = Field(..., min_length=2, max_length=128, description="Location or road sector name")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude of sector reference point")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude of sector reference point")
    is_active: bool = Field(default=True, description="Active monitoring status")
    assigned_operator_name: str = Field(..., min_length=2, max_length=128, description="Assigned engineer / operator name")
    assigned_operator_id: Optional[str] = Field(None, description="Operator / officer employee identifier")
    assigned_operator_email: Optional[str] = Field(None, description="Operator contact email")
    assigned_operator_phone: Optional[str] = Field(None, description="Operator contact phone number")
    jurisdiction: str = Field(default="PUNE_MUNICIPAL_CORP", description="Municipal jurisdiction")
    description: Optional[str] = Field(None, description="Operational notes or landmark context")


class LocationCreate(LocationBase):
    """Payload for manually registering a monitoring location."""
    pass


class LocationUpdate(BaseModel):
    """Payload for updating an existing monitoring location."""
    name: Optional[str] = Field(None, min_length=2, max_length=128)
    latitude: Optional[float] = Field(None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(None, ge=-180.0, le=180.0)
    is_active: Optional[bool] = None
    assigned_operator_name: Optional[str] = Field(None, min_length=2, max_length=128)
    assigned_operator_id: Optional[str] = None
    assigned_operator_email: Optional[str] = None
    assigned_operator_phone: Optional[str] = None
    jurisdiction: Optional[str] = None
    description: Optional[str] = None


class LocationStats(BaseModel):
    """Real-time complaint statistics and map marker status for a location."""
    location_id: str = Field(..., description="Target location identifier")
    total_complaints: int = Field(default=0, description="Total complaints associated with this location")
    pending_complaints: int = Field(default=0, description="Complaints awaiting resolution or review")
    acknowledged_complaints: int = Field(default=0, description="Complaints acknowledged by officer")
    escalated_complaints: int = Field(default=0, description="Complaints exceeding 24h SLA")
    status: str = Field(default="GREEN", description="Marker status tier: GREEN (clear), ORANGE (pending), RED (escalated)")
    latest_complaint_id: Optional[str] = Field(None, description="Most recent complaint identifier")
    latest_complaint_status: Optional[str] = Field(None, description="Most recent complaint status")


class LocationSummary(LocationBase):
    """Summary record for a monitoring location including real-time complaint status."""
    id: int
    created_at: datetime
    updated_at: datetime
    stats: Optional[LocationStats] = None

    model_config = ConfigDict(from_attributes=True)


class LocationDetail(LocationSummary):
    """Comprehensive location record with associated metrics."""
    video_count: int = Field(default=0, description="Number of survey videos recorded in this sector")

    model_config = ConfigDict(from_attributes=True)
