"""
24-Hour Government Complaint Escalation Engine
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime, timezone
import logging
from typing import Dict, Any, Optional, List

from src.database.config import get_session_factory
from src.database.models import ComplaintStatus
from src.database.repository import PotholeRepository
from src.notifications.service import NotificationService

logger = logging.getLogger(__name__)

# Sample verified hierarchy mapping (jurisdiction -> list of officers ordered by seniority)
# In production, this is sourced from the municipal administrative registry.
VERIFIED_ESCALATION_HIERARCHY: Dict[str, List[Dict[str, str]]] = {
    "PUNE_MUNICIPAL_CORP": [
        {"level": 1, "id": "OFF_PUNE_01", "name": "Junior Road Engineer", "email": "junior.engineer@pune.gov.in"},
        {"level": 2, "id": "OFF_PUNE_02", "name": "Executive Road Engineer", "email": "executive.engineer@pune.gov.in"},
        {"level": 3, "id": "OFF_PUNE_03", "name": "Chief Municipal Engineer", "email": "chief.engineer@pune.gov.in"},
    ]
}


def resolve_senior_officer(
    jurisdiction: Optional[str],
    current_level: int,
    session=None,
) -> Optional[Dict[str, str]]:
    """
    Safely resolve the next authorized officer in the administrative escalation chain.
    First checks database for designated Senior Operator; falls back to verified hierarchy.
    """
    if session:
        try:
            from src.database.models import Operator
            senior_op = session.query(Operator).filter(
                Operator.is_senior == True,
                Operator.is_active == True,
            ).first()
            if senior_op:
                return {
                    "level": current_level + 1,
                    "id": senior_op.operator_id,
                    "name": senior_op.name,
                    "email": senior_op.email,
                    "phone": senior_op.phone or "",
                    "designation": senior_op.designation,
                }
        except Exception as e:
            logger.warning(f"Error resolving senior operator from database: {e}")

    if not jurisdiction or jurisdiction not in VERIFIED_ESCALATION_HIERARCHY:
        return None

    hierarchy = VERIFIED_ESCALATION_HIERARCHY[jurisdiction]
    target_level = current_level + 1
    for officer in hierarchy:
        if officer["level"] == target_level:
            return officer
    return None


def run_escalation_check(
    session_factory=None,
    notification_service: Optional[NotificationService] = None,
) -> Dict[str, Any]:
    """
    Scan for complaints that have breached the 24-hour acknowledgement SLA.
    Applies strict governance:
    - Only escalates unacknowledged complaints.
    - If verified senior officer exists, dispatches notification and updates status to ESCALATED.
    - If unverified, flags for manual intervention (ESCALATION_PENDING) without inventing recipients.
    """
    factory = session_factory or get_session_factory()
    now_utc = datetime.now(timezone.utc)
    escalated_count = 0
    manual_flagged_count = 0

    with factory() as session:
        repo = PotholeRepository(session)
        notif_svc = notification_service or NotificationService(repo)

        overdue_complaints = repo.get_pending_escalations(now_utc=now_utc)
        logger.info(f"Escalation check found {len(overdue_complaints)} complaints past deadline.")

        for complaint in overdue_complaints:
            # Defensive check: if already acknowledged or resolved, skip
            if complaint.acknowledged_at or complaint.status in (
                ComplaintStatus.ACKNOWLEDGED.value,
                ComplaintStatus.RESOLVED.value,
            ):
                continue

            target_level = complaint.current_escalation_level + 1
            senior_officer = resolve_senior_officer(
                complaint.jurisdiction, complaint.current_escalation_level, session=session
            )

            if senior_officer:
                # Dispatch notification to verified senior officer
                notif_svc.dispatch_escalation_alert(
                    complaint=complaint,
                    recipient_email=senior_officer["email"],
                    escalation_level=target_level,
                    recipient_name=senior_officer["name"],
                )

                old_status = complaint.status
                prev_officer_id = complaint.assigned_officer_id
                complaint.status = ComplaintStatus.ESCALATED.value
                complaint.current_escalation_level = target_level
                complaint.assigned_officer_id = senior_officer["id"]
                complaint.assigned_officer_name = senior_officer["name"]
                complaint.assigned_officer_email = senior_officer["email"]
                complaint.requires_manual_escalation = False

                repo.create_escalation_event(
                    complaint_db_id=complaint.id,
                    escalation_level=target_level,
                    deadline_utc=complaint.escalation_deadline_utc,
                    previous_officer_id=prev_officer_id,
                    escalated_to_officer_id=senior_officer["id"],
                    escalation_status="DISPATCHED",
                    notes=f"Escalated to {senior_officer['name']} ({senior_officer['id']}).",
                )

                from src.database.models import ComplaintAuditLog
                audit = ComplaintAuditLog(
                    complaint_id=complaint.id,
                    action=f"ESCALATED_LEVEL_{target_level}",
                    from_status=old_status,
                    to_status=ComplaintStatus.ESCALATED.value,
                    actor="ESCALATION_ENGINE",
                    details=f"24h deadline expired without acknowledgement. Escalated to {senior_officer['name']}.",
                )
                repo.session.add(audit)
                escalated_count += 1
            else:
                # Strict safety boundary: No verified recipient exists
                old_status = complaint.status
                complaint.status = ComplaintStatus.ESCALATION_PENDING.value
                complaint.requires_manual_escalation = True

                repo.create_escalation_event(
                    complaint_db_id=complaint.id,
                    escalation_level=target_level,
                    deadline_utc=complaint.escalation_deadline_utc,
                    previous_officer_id=complaint.assigned_officer_id,
                    escalated_to_officer_id=None,
                    escalation_status="MANUAL_INTERVENTION_REQUIRED",
                    notes="No verified senior officer in administrative hierarchy. Flagged for manual review.",
                )

                from src.database.models import ComplaintAuditLog
                audit = ComplaintAuditLog(
                    complaint_id=complaint.id,
                    action="ESCALATION_MANUAL_REQUIRED",
                    from_status=old_status,
                    to_status=ComplaintStatus.ESCALATION_PENDING.value,
                    actor="ESCALATION_ENGINE",
                    details="24h SLA breached. No verified senior officer hierarchy. Flagged for manual intervention.",
                )
                repo.session.add(audit)
                manual_flagged_count += 1

        session.commit()

    return {
        "overdue_scanned": len(overdue_complaints),
        "officer_escalated": escalated_count,
        "manual_review_flagged": manual_flagged_count,
        "timestamp": now_utc.isoformat(),
    }
