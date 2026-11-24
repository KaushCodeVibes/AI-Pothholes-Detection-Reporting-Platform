"""
Operator & Database Management Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 8
"""
from datetime import datetime
import json
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field, field_validator


class OperatorBase(BaseModel):
    """Core attributes defining a municipal field or senior operator."""
    operator_id: str = Field(..., min_length=2, max_length=64, description="Unique operator identifier")
    name: str = Field(..., min_length=2, max_length=128, description="Operator full name")
    email: str = Field(..., min_length=5, max_length=256, description="Operator email address")
    phone: Optional[str] = Field(None, max_length=32, description="Contact phone number")
    designation: str = Field(default="Field Officer", max_length=128, description="Official job title / designation")
    role: str = Field(default="OPERATOR", description="Role: OPERATOR or SENIOR_OPERATOR")
    is_active: bool = Field(default=True, description="Active status")
    department: str = Field(default="Roads & Infrastructure", max_length=128, description="Department name")
    jurisdiction: str = Field(default="PUNE_MUNICIPAL_CORP", max_length=128, description="Municipal jurisdiction")
    assigned_locations: List[str] = Field(default_factory=list, description="List of assigned monitoring location IDs")

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        clean = v.strip().lower()
        if "@" not in clean or "." not in clean.split("@")[-1]:
            raise ValueError(f"Invalid email address format: '{v}'")
        return clean


class OperatorCreate(OperatorBase):
    """Payload for registering a new operator."""
    pass


class OperatorUpdate(BaseModel):
    """Payload for modifying an existing operator."""
    name: Optional[str] = Field(None, min_length=2, max_length=128)
    email: Optional[str] = Field(None, min_length=5, max_length=256)
    phone: Optional[str] = Field(None, max_length=32)
    designation: Optional[str] = Field(None, max_length=128)
    role: Optional[str] = None
    is_active: Optional[bool] = None
    is_senior: Optional[bool] = None
    department: Optional[str] = Field(None, max_length=128)
    jurisdiction: Optional[str] = Field(None, max_length=128)
    assigned_locations: Optional[List[str]] = None

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        clean = v.strip().lower()
        if "@" not in clean or "." not in clean.split("@")[-1]:
            raise ValueError(f"Invalid email address format: '{v}'")
        return clean


class OperatorResponse(OperatorBase):
    """Operator details returned by the API."""
    id: int
    is_senior: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @classmethod
    def from_orm_model(cls, op) -> "OperatorResponse":
        locs = []
        if op.assigned_locations_json:
            try:
                locs = json.loads(op.assigned_locations_json)
            except Exception:
                locs = []
        return cls(
            id=op.id,
            operator_id=op.operator_id,
            name=op.name,
            email=op.email,
            phone=op.phone,
            designation=op.designation,
            role=op.role,
            is_active=op.is_active,
            is_senior=op.is_senior,
            department=op.department,
            jurisdiction=op.jurisdiction,
            assigned_locations=locs,
            created_at=op.created_at,
            updated_at=op.updated_at,
        )


class SeniorOperatorUpdate(BaseModel):
    """Payload for updating designated Senior Operator details."""
    name: str = Field(..., min_length=2, max_length=128)
    email: str = Field(..., min_length=5, max_length=256)
    phone: Optional[str] = Field(None, max_length=32)
    designation: str = Field(default="Senior Operator", max_length=128)
    department: Optional[str] = Field(default="Municipal Grievance Escalations", max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        clean = v.strip().lower()
        if "@" not in clean or "." not in clean.split("@")[-1]:
            raise ValueError(f"Invalid email address format: '{v}'")
        return clean


class DatabaseOverviewResponse(BaseModel):
    """System-wide operational metrics from the database."""
    total_locations: int
    total_operators: int
    total_senior_operators: int
    total_videos: int
    total_observations: int
    total_complaints: int
    active_escalations: int
