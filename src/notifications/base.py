"""
Abstract Notification Provider Interface
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional, Dict, Any


@dataclass
class NotificationDeliveryResult:
    """Outcome of an email/notification dispatch attempt."""
    success: bool
    provider: str
    message_id: Optional[str] = None
    error_message: Optional[str] = None
    timestamp: datetime = datetime.now(timezone.utc)
    metadata: Optional[Dict[str, Any]] = None


class BaseNotificationProvider(ABC):
    """Abstract base class for notification delivery providers."""

    @abstractmethod
    def send_notification(
        self,
        recipient_email: str,
        subject: str,
        body_text: str,
        body_html: Optional[str] = None,
        recipient_name: Optional[str] = None,
    ) -> NotificationDeliveryResult:
        """
        Deliver a notification to the specified recipient.
        
        Args:
            recipient_email: Verified officer or department email address
            subject: Email subject line
            body_text: Plaintext content
            body_html: Optional HTML rendered content
            recipient_name: Optional human name
            
        Returns:
            NotificationDeliveryResult
        """
        pass

    @abstractmethod
    def is_healthy(self) -> bool:
        """Verify provider availability."""
        pass
