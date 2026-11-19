"""
Notification Dispatch & Audit Service
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime, timezone
import logging
import os
from typing import Optional

from src.database.models import Complaint
from src.database.repository import PotholeRepository
from .base import BaseNotificationProvider, NotificationDeliveryResult
from .mock_provider import MockNotificationProvider
from .smtp_provider import SMTPNotificationProvider
from .templates import render_initial_complaint_email, render_escalation_email

logger = logging.getLogger(__name__)


def get_default_notification_provider() -> BaseNotificationProvider:
    """Factory returning configured notification provider based on environment."""
    provider_type = os.environ.get("NOTIFICATION_PROVIDER", "mock").lower()
    if provider_type == "smtp":
        return SMTPNotificationProvider(
            host=os.environ.get("SMTP_HOST", "localhost"),
            port=int(os.environ.get("SMTP_PORT", 587)),
            username=os.environ.get("SMTP_USER"),
            password=os.environ.get("SMTP_PASSWORD"),
            use_tls=os.environ.get("SMTP_USE_TLS", "true").lower() in ("true", "1", "yes"),
            sender_email=os.environ.get("SMTP_SENDER", "notifications@pothole-platform.local"),
            enabled=os.environ.get("NOTIFICATION_ENABLED", "false").lower() in ("true", "1", "yes"),
        )
    return MockNotificationProvider()


class NotificationService:
    """Service handling idempotent notification dispatch and audit logging."""

    def __init__(
        self,
        repo: PotholeRepository,
        provider: Optional[BaseNotificationProvider] = None,
    ):
        self.repo = repo
        self.provider = provider or get_default_notification_provider()

    def dispatch_complaint_submission(
        self,
        complaint: Complaint,
        recipient_email: str,
        recipient_name: Optional[str] = None,
    ) -> NotificationDeliveryResult:
        """
        Idempotently dispatch official complaint notification to assigned officer.
        """
        idempotency_key = f"notif_sub_{complaint.complaint_id}_{recipient_email}"
        
        # Check if already logged / sent
        log = self.repo.create_notification_log(
            complaint_db_id=complaint.id,
            notification_type="INITIAL_SUBMISSION",
            recipient_email=recipient_email,
            subject=f"[{complaint.severity}] Road Defect Grievance #{complaint.complaint_id}",
            idempotency_key=idempotency_key,
            recipient_name=recipient_name,
            provider=self.provider.__class__.__name__,
        )
        if log.status == "SENT":
            logger.info(f"Notification {idempotency_key} already sent. Skipping duplicate dispatch.")
            return NotificationDeliveryResult(
                success=True,
                provider=self.provider.__class__.__name__,
                message_id=log.notification_id,
            )

        subject, text_body, html_body = render_initial_complaint_email(
            complaint_id=complaint.complaint_id,
            title=complaint.title,
            description=complaint.description,
            severity=complaint.severity,
            latitude=complaint.vehicle_observation_latitude,
            longitude=complaint.vehicle_observation_longitude,
            confidence_radius_m=complaint.provisional_confidence_radius_m,
            safety_disclaimer=complaint.safety_disclaimer,
            recipient_name=recipient_name,
        )

        result = self.provider.send_notification(
            recipient_email=recipient_email,
            subject=subject,
            body_text=text_body,
            body_html=html_body,
            recipient_name=recipient_name,
        )

        status_str = "SENT" if result.success else "FAILED"
        self.repo.update_notification_status(
            notification_id=log.notification_id,
            status=status_str,
            error_message=result.error_message,
        )
        return result

    def dispatch_escalation_alert(
        self,
        complaint: Complaint,
        recipient_email: str,
        escalation_level: int,
        recipient_name: Optional[str] = None,
    ) -> NotificationDeliveryResult:
        """
        Idempotently dispatch 24-hour escalation alert to senior officer.
        """
        idempotency_key = f"notif_esc_{complaint.complaint_id}_lvl{escalation_level}_{recipient_email}"
        
        log = self.repo.create_notification_log(
            complaint_db_id=complaint.id,
            notification_type=f"ESCALATION_LEVEL_{escalation_level}",
            recipient_email=recipient_email,
            subject=f"[ESCALATION LEVEL {escalation_level}] Overdue Grievance #{complaint.complaint_id}",
            idempotency_key=idempotency_key,
            recipient_name=recipient_name,
            provider=self.provider.__class__.__name__,
        )
        if log.status == "SENT":
            logger.info(f"Escalation notification {idempotency_key} already sent. Skipping duplicate.")
            return NotificationDeliveryResult(
                success=True,
                provider=self.provider.__class__.__name__,
                message_id=log.notification_id,
            )

        deadline_str = complaint.escalation_deadline_utc.isoformat() if complaint.escalation_deadline_utc else "Unknown"

        subject, text_body, html_body = render_escalation_email(
            complaint_id=complaint.complaint_id,
            title=complaint.title,
            severity=complaint.severity,
            escalation_level=escalation_level,
            original_officer_name=complaint.assigned_officer_name,
            deadline_utc_iso=deadline_str,
            safety_disclaimer=complaint.safety_disclaimer,
            recipient_name=recipient_name,
        )

        result = self.provider.send_notification(
            recipient_email=recipient_email,
            subject=subject,
            body_text=text_body,
            body_html=html_body,
            recipient_name=recipient_name,
        )

        status_str = "SENT" if result.success else "FAILED"
        self.repo.update_notification_status(
            notification_id=log.notification_id,
            status=status_str,
            error_message=result.error_message,
        )
        return result
