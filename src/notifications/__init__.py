"""
Notifications Package Interface
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from .base import BaseNotificationProvider, NotificationDeliveryResult
from .mock_provider import MockNotificationProvider
from .smtp_provider import SMTPNotificationProvider
from .service import NotificationService, get_default_notification_provider
from .templates import render_initial_complaint_email, render_escalation_email

__all__ = [
    "BaseNotificationProvider",
    "NotificationDeliveryResult",
    "MockNotificationProvider",
    "SMTPNotificationProvider",
    "NotificationService",
    "get_default_notification_provider",
    "render_initial_complaint_email",
    "render_escalation_email",
]
