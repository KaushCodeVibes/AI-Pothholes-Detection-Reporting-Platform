"""
Escalation Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class EscalationEventResponse(BaseModel):
    """Record of an automated or manual 24-hour escalation action."""
    event_id: str = Field(..., description="Unique escalation event identifier")
    complaint_id: str = Field(..., description="Target complaint ID")
    escalation_level: int = Field(..., description="Escalated level (e.g. 1, 2)")
    deadline_utc: datetime = Field(..., description="The SLA deadline that was breached")
    triggered_at: datetime = Field(..., description="Timestamp when escalation fired")
    previous_officer_id: Optional[str] = Field(None, description="Previous unacknowledging officer")
    escalated_to_officer_id: Optional[str] = Field(None, description="Senior officer notified")
    escalation_status: str = Field(..., description="Status (DISPATCHED, MANUAL_INTERVENTION_REQUIRED)")
    notes: Optional[str] = Field(None, description="Operational notes")

    model_config = ConfigDict(from_attributes=True)


class EscalationCheckResult(BaseModel):
    """Result of an evaluation run of the 24-hour escalation engine."""
    overdue_scanned: int = Field(..., description="Total unacknowledged complaints past deadline")
    officer_escalated: int = Field(..., description="Complaints escalated to a verified senior officer")
    manual_review_flagged: int = Field(..., description="Complaints flagged for manual review")
    timestamp: str = Field(..., description="UTC timestamp of check execution")
