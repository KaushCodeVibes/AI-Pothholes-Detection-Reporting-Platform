"""
Escalation Events Router
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from typing import Tuple
from fastapi import APIRouter, Depends

from src.api.dependencies import get_repository, pagination_params
from src.api.exceptions import NotFoundError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.escalation import EscalationEventResponse, EscalationCheckResult
from src.database.models import EscalationEvent
from src.database.repository import PotholeRepository
from src.workers.escalation_worker import run_escalation_check

router = APIRouter(prefix="/escalations", tags=["Escalations"])


def map_escalation_response(ev: EscalationEvent) -> EscalationEventResponse:
    complaint_id_str = ev.complaint.complaint_id if ev.complaint else str(ev.complaint_id)
    return EscalationEventResponse(
        event_id=ev.event_id,
        complaint_id=complaint_id_str,
        escalation_level=ev.escalation_level,
        deadline_utc=ev.deadline_utc,
        triggered_at=ev.triggered_at,
        previous_officer_id=ev.previous_officer_id,
        escalated_to_officer_id=ev.escalated_to_officer_id,
        escalation_status=ev.escalation_status,
        notes=ev.notes,
    )


@router.get("", response_model=PaginatedResponse[EscalationEventResponse])
def list_escalation_events(
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """
    List all 24-hour escalation trigger events.
    """
    limit, offset = pagination
    events, total = repo.list_escalations(limit=limit, offset=offset)
    items = [map_escalation_response(e) for e in events]
    return PaginatedResponse[EscalationEventResponse](items=items, total=total, limit=limit, offset=offset)


@router.get("/{event_id}", response_model=EscalationEventResponse)
def get_escalation_event(
    event_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """
    Retrieve details of a specific escalation event.
    """
    event = repo.get_escalation_event(event_id)
    if not event:
        raise NotFoundError(f"Escalation event '{event_id}' not found.")
    return map_escalation_response(event)


@router.post("/check", response_model=EscalationCheckResult)
def trigger_escalation_check():
    """
    Manually evaluate the 24-hour escalation engine to process any overdue grievances.
    Typically invoked by Celery Beat scheduler or an external cron runner.
    """
    result = run_escalation_check()
    return EscalationCheckResult(
        overdue_scanned=result["overdue_scanned"],
        officer_escalated=result["officer_escalated"],
        manual_review_flagged=result["manual_review_flagged"],
        timestamp=result["timestamp"],
    )
