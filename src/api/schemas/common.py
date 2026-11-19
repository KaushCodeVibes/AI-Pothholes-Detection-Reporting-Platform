"""
Common Pydantic Schemas
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime
from typing import Generic, TypeVar, List, Optional, Any, Dict
from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class ErrorResponse(BaseModel):
    """Standardized error payload schema."""
    error: str = Field(..., description="Machine-readable error code")
    message: str = Field(..., description="Human-readable error description")
    status_code: int = Field(..., description="HTTP status code")
    timestamp: datetime = Field(..., description="UTC ISO-8601 timestamp")
    details: Optional[Any] = Field(None, description="Optional diagnostic details")


class PaginatedResponse(BaseModel, Generic[T]):
    """Generic pagination envelope."""
    items: List[T] = Field(..., description="Page of records")
    total: int = Field(..., description="Total matching records across all pages")
    limit: int = Field(..., description="Limit applied to page")
    offset: int = Field(..., description="Offset applied to page")

    model_config = ConfigDict(from_attributes=True)


class HealthLiveResponse(BaseModel):
    """Liveness probe response."""
    status: str = Field(default="alive", description="Process liveness state")
    timestamp: datetime = Field(..., description="UTC timestamp")


class DatabaseHealth(BaseModel):
    connected: bool = Field(..., description="Whether database connection succeeded")
    dialect: str = Field(..., description="Database engine dialect (sqlite, postgresql)")
    postgis_available: bool = Field(..., description="Whether PostGIS extension is active")
    error: Optional[str] = Field(None, description="Error message if connection failed")


class StorageHealth(BaseModel):
    backend: str = Field(..., description="Storage backend type ('local', 's3')")
    accessible: bool = Field(..., description="Whether storage root/bucket is accessible")


class HealthReadyResponse(BaseModel):
    """Readiness probe response detailing subsystem health."""
    status: str = Field(..., description="'ready' when all systems operational, otherwise 'degraded'")
    database: DatabaseHealth = Field(..., description="Database status")
    storage: StorageHealth = Field(..., description="Object storage status")
    timestamp: datetime = Field(..., description="UTC timestamp")
