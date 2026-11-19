"""
Mock Notification Provider for Testing & Local Development
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime, timezone
import logging
from typing import List, Dict, Any, Optional
import uuid

from .base import BaseNotificationProvider, NotificationDeliveryResult

logger = logging.getLogger(__name__)


class MockNotificationProvider(BaseNotificationProvider):
    """
    In-memory notification provider recording dispatched messages.
    Guarantees no actual network transmissions take place during testing.
    """

    def __init__(self, simulate_failure: bool = False):
        self.sent_notifications: List[Dict[str, Any]] = []
        self.simulate_failure = simulate_failure

    def send_notification(
        self,
        recipient_email: str,
        subject: str,
        body_text: str,
        body_html: Optional[str] = None,
        recipient_name: Optional[str] = None,
    ) -> NotificationDeliveryResult:
        if self.simulate_failure:
            logger.warning(f"MockNotificationProvider: Simulated delivery failure to {recipient_email}")
            return NotificationDeliveryResult(
                success=False,
                provider="mock",
                error_message="Simulated notification delivery error",
                timestamp=datetime.now(timezone.utc),
            )

        msg_id = f"mock_{uuid.uuid4().hex[:10]}"
        record = {
            "message_id": msg_id,
            "recipient_email": recipient_email,
            "recipient_name": recipient_name,
            "subject": subject,
            "body_text": body_text,
            "body_html": body_html,
            "timestamp": datetime.now(timezone.utc),
        }
        self.sent_notifications.append(record)
        logger.info(f"MockNotificationProvider: Dispatched email to {recipient_email} (ID: {msg_id})")

        return NotificationDeliveryResult(
            success=True,
            provider="mock",
            message_id=msg_id,
            timestamp=record["timestamp"],
            metadata={"record_count": len(self.sent_notifications)},
        )

    def is_healthy(self) -> bool:
        return True

    def clear(self):
        self.sent_notifications.clear()
