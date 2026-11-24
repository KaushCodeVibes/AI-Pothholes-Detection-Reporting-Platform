"""
Complaints & Municipal Grievance Router
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
import json
from typing import Optional, Tuple, List
from fastapi import APIRouter, Depends, Query, status

from src.api.dependencies import get_repository, pagination_params
from src.api.exceptions import ObservationNotFoundError, NotFoundError, ConflictError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.complaint import (
    ComplaintCreateRequest,
    ComplaintApproveRequest,
    ComplaintRejectRequest,
    ComplaintAcknowledgeRequest,
    ComplaintSummary,
    ComplaintDetail,
    ComplaintAuditLogResponse,
)
from src.database.models import Complaint
from src.database.repository import PotholeRepository
from src.notifications.service import NotificationService

router = APIRouter(tags=["Government Complaints"])


def map_complaint_summary(c: Complaint) -> ComplaintSummary:
    obs_id_str = c.observation.observation_id if c.observation else str(c.observation_id)
    return ComplaintSummary(
        complaint_id=c.complaint_id,
        observation_id=obs_id_str,
        status=c.status,
        severity=c.severity,
        title=c.title,
        approval_status=c.approval_status,
        jurisdiction=c.jurisdiction,
        assigned_officer_name=c.assigned_officer_name,
        submitted_at=c.submitted_at,
        escalation_deadline_utc=c.escalation_deadline_utc,
        current_escalation_level=c.current_escalation_level,
        requires_manual_escalation=c.requires_manual_escalation,
        location_id=c.location_id,
        created_at=c.created_at,
    )


def map_complaint_detail(c: Complaint) -> ComplaintDetail:
    obs_id_str = c.observation.observation_id if c.observation else str(c.observation_id)
    evidence_urls = []
    if c.evidence_urls_json:
        try:
            evidence_urls = json.loads(c.evidence_urls_json)
        except Exception:
            pass

    return ComplaintDetail(
        complaint_id=c.complaint_id,
        observation_id=obs_id_str,
        status=c.status,
        severity=c.severity,
        title=c.title,
        description=c.description,
        evidence_urls=evidence_urls,
        vehicle_observation_latitude=c.vehicle_observation_latitude,
        vehicle_observation_longitude=c.vehicle_observation_longitude,
        provisional_confidence_radius_m=c.provisional_confidence_radius_m,
        safety_disclaimer=c.safety_disclaimer,
        jurisdiction=c.jurisdiction,
        assigned_officer_id=c.assigned_officer_id,
        assigned_officer_name=c.assigned_officer_name,
        assigned_officer_email=c.assigned_officer_email,
        approval_status=c.approval_status,
        approved_by=c.approved_by,
        approved_at=c.approved_at,
        submitted_at=c.submitted_at,
        acknowledged_at=c.acknowledged_at,
        acknowledged_by=c.acknowledged_by,
        acknowledgement_source=c.acknowledgement_source,
        resolution_at=c.resolution_at,
        escalation_deadline_utc=c.escalation_deadline_utc,
        current_escalation_level=c.current_escalation_level,
        requires_manual_escalation=c.requires_manual_escalation,
        created_at=c.created_at,
        updated_at=c.updated_at,
    )


@router.post(
    "/observations/{observation_id}/complaints",
    response_model=ComplaintDetail,
    status_code=status.HTTP_201_CREATED,
)
def create_complaint_draft(
    observation_id: str,
    request: ComplaintCreateRequest,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Create a new human-reviewed complaint draft linked to a verified defect observation.
    Maintains location governance with vehicle observation coordinates and disclaimers.
    """
    obs = repo.get_observation_by_id(observation_id)
    if not obs:
        raise ObservationNotFoundError(f"Observation '{observation_id}' not found.")

    complaint = repo.create_complaint(
        observation_id=observation_id,
        title=request.title,
        description=request.description,
        severity=request.severity,
        evidence_urls=request.evidence_urls,
        location_id=request.location_id,
        actor="API_USER",
    )
    return map_complaint_detail(complaint)


@router.get("/complaints", response_model=PaginatedResponse[ComplaintSummary])
def list_complaints(
    status: Optional[str] = Query(None, description="Filter by complaint status"),
    severity: Optional[str] = Query(None, description="Filter by severity"),
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List municipal complaints with pagination and filtering.
    """
    limit, offset = pagination
    complaints, total = repo.list_complaints(status=status, severity=severity, limit=limit, offset=offset)
    items = [map_complaint_summary(c) for c in complaints]
    return PaginatedResponse[ComplaintSummary](items=items, total=total, limit=limit, offset=offset)


@router.get("/complaints/{complaint_id}", response_model=ComplaintDetail)
def get_complaint(
    complaint_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve full details, officer assignments, and escalation deadlines of a grievance.
    """
    complaint = repo.get_complaint_by_id(complaint_id)
    if not complaint:
        raise NotFoundError(f"Complaint '{complaint_id}' not found.")
    return map_complaint_detail(complaint)


@router.post("/complaints/{complaint_id}/approve", response_model=ComplaintDetail)
def approve_complaint(
    complaint_id: str,
    request: ComplaintApproveRequest,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Human administrative review approval. Transitions complaint from DRAFT to APPROVED.
    """
    try:
        updated = repo.approve_complaint(
            complaint_id_str=complaint_id,
            approved_by=request.approved_by,
            assigned_officer_id=request.assigned_officer_id,
            assigned_officer_name=request.assigned_officer_name,
            assigned_officer_email=request.assigned_officer_email,
            jurisdiction=request.jurisdiction,
        )
        return map_complaint_detail(updated)
    except ValueError as e:
        raise ConflictError(str(e))


@router.post("/complaints/{complaint_id}/reject", response_model=ComplaintDetail)
def reject_complaint(
    complaint_id: str,
    request: ComplaintRejectRequest,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Human administrative review rejection. Transitions complaint to REJECTED.
    """
    try:
        updated = repo.reject_complaint(
            complaint_id_str=complaint_id,
            rejected_by=request.rejected_by,
            reason=request.reason,
        )
        return map_complaint_detail(updated)
    except ValueError as e:
        raise ConflictError(str(e))


@router.post("/complaints/{complaint_id}/submit", response_model=ComplaintDetail)
def submit_complaint(
    complaint_id: str,
    timeout_minutes: Optional[int] = Query(
        None,
        description="Response deadline in minutes (e.g. 5 for demo response workflow). If omitted, defaults to 24h statutory SLA.",
    ),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Officially submit an approved complaint.
    Sets the response deadline (5-minute demo response or 24-hour statutory SLA) and dispatches initial notification.
    """
    complaint = repo.get_complaint_by_id(complaint_id)
    if not complaint:
        raise NotFoundError(f"Complaint '{complaint_id}' not found.")

    if complaint.status != "APPROVED":
        raise ConflictError(f"Complaint must be in APPROVED status before submission. Current: {complaint.status}")

    try:
        submitted = repo.submit_complaint(
            complaint_id_str=complaint_id,
            actor="ADMIN_SUBMITTER",
            escalation_timeout_minutes=timeout_minutes,
        )
        
        # Dispatch notification to assigned officer if email is configured
        if submitted.assigned_officer_email:
            notif_service = NotificationService(repo)
            notif_service.dispatch_complaint_submission(
                complaint=submitted,
                recipient_email=submitted.assigned_officer_email,
                recipient_name=submitted.assigned_officer_name,
            )

        return map_complaint_detail(submitted)
    except ValueError as e:
        raise ConflictError(str(e))


@router.post("/complaints/{complaint_id}/acknowledge", response_model=ComplaintDetail)
def acknowledge_complaint(
    complaint_id: str,
    request: ComplaintAcknowledgeRequest,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Record explicit officer acknowledgement.
    Stops the 24-hour escalation clock and transitions status to ACKNOWLEDGED.
    """
    try:
        acknowledged = repo.acknowledge_complaint(
            complaint_id_str=complaint_id,
            acknowledged_by=request.acknowledged_by,
            source=request.source,
        )
        return map_complaint_detail(acknowledged)
    except ValueError as e:
        raise ConflictError(str(e))


@router.get("/complaints/{complaint_id}/history", response_model=List[ComplaintAuditLogResponse])
def get_complaint_history(
    complaint_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve complete audit trail for a complaint.
    """
    complaint = repo.get_complaint_by_id(complaint_id)
    if not complaint:
        raise NotFoundError(f"Complaint '{complaint_id}' not found.")

    history = repo.get_complaint_audit_history(complaint_id)
    return [ComplaintAuditLogResponse.model_validate(h) for h in history]
