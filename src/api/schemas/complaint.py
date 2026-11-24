"""
Complaint & Grievance Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field


class ComplaintCreateRequest(BaseModel):
    """Payload to initiate a human-reviewed grievance draft from an observation."""
    title: str = Field(..., min_length=3, max_length=256, description="Summary title of the defect grievance")
    description: str = Field(..., min_length=5, description="Detailed explanation of the road surface condition")
    severity: str = Field(default="MEDIUM", description="Severity classification (LOW, MEDIUM, HIGH, CRITICAL)")
    evidence_urls: Optional[List[str]] = Field(default_factory=list, description="Links or storage keys to photo evidence")
    location_id: Optional[str] = Field(None, description="Optional monitoring location identifier")


class ComplaintApproveRequest(BaseModel):
    """Payload for human administrative approval before official submission."""
    approved_by: str = Field(..., min_length=2, description="Identity/name of approving authority")
    jurisdiction: Optional[str] = Field(None, description="Verified administrative jurisdiction")
    assigned_officer_id: Optional[str] = Field(None, description="Verified assigned officer ID")
    assigned_officer_name: Optional[str] = Field(None, description="Verified assigned officer name")
    assigned_officer_email: Optional[str] = Field(None, description="Verified officer official email")


class ComplaintRejectRequest(BaseModel):
    """Payload for administrative rejection of a draft grievance."""
    rejected_by: str = Field(..., min_length=2, description="Identity/name of rejecting authority")
    reason: str = Field(..., min_length=3, description="Justification for rejection")


class ComplaintAcknowledgeRequest(BaseModel):
    """Payload recording explicit officer acknowledgement."""
    acknowledged_by: str = Field(..., min_length=2, description="Name or officer ID of the acknowledging party")
    source: str = Field(default="API", description="Channel of acknowledgement (e.g. PORTAL, API, DISPATCH)")


class ComplaintAuditLogResponse(BaseModel):
    """Audit log entry capturing state transitions."""
    id: int
    complaint_id: int
    action: str
    from_status: Optional[str]
    to_status: str
    actor: str
    details: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ComplaintSummary(BaseModel):
    """Summary of a government complaint record."""
    complaint_id: str = Field(..., description="Unique grievance identifier")
    observation_id: str = Field(..., description="Linked observation ID")
    status: str = Field(..., description="Complaint lifecycle status")
    severity: str = Field(..., description="Severity tier")
    title: str = Field(..., description="Grievance title")
    approval_status: str = Field(..., description="Administrative approval state")
    jurisdiction: Optional[str] = Field(None, description="Responsible jurisdiction")
    assigned_officer_name: Optional[str] = Field(None, description="Assigned officer name")
    submitted_at: Optional[datetime] = Field(None, description="Dispatch timestamp")
    escalation_deadline_utc: Optional[datetime] = Field(None, description="24-hour acknowledgement deadline")
    current_escalation_level: int = Field(default=0, description="Escalation level (0 = initial, 1 = escalated)")
    requires_manual_escalation: bool = Field(default=False, description="Flagged for manual triage")
    location_id: Optional[str] = Field(None, description="Linked monitoring location ID")
    created_at: datetime = Field(..., description="Creation timestamp")

    model_config = ConfigDict(from_attributes=True)


class ComplaintDetail(ComplaintSummary):
    """Full complaint details including evidence, safety disclaimer, and timestamps."""
    description: str
    evidence_urls: List[str] = Field(default_factory=list)
    vehicle_observation_latitude: Optional[float]
    vehicle_observation_longitude: Optional[float]
    provisional_confidence_radius_m: Optional[float]
    safety_disclaimer: str
    assigned_officer_id: Optional[str]
    assigned_officer_email: Optional[str]
    approved_by: Optional[str]
    approved_at: Optional[datetime]
    acknowledged_at: Optional[datetime]
    acknowledged_by: Optional[str]
    acknowledgement_source: Optional[str]
    resolution_at: Optional[datetime]
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
