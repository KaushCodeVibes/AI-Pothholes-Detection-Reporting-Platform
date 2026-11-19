"""
SMTP Email Notification Provider
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
import smtplib
from typing import Optional

from .base import BaseNotificationProvider, NotificationDeliveryResult

logger = logging.getLogger(__name__)


class SMTPNotificationProvider(BaseNotificationProvider):
    """
    SMTP email delivery provider for production environments.
    """

    def __init__(
        self,
        host: str = "localhost",
        port: int = 587,
        username: Optional[str] = None,
        password: Optional[str] = None,
        use_tls: bool = True,
        sender_email: str = "notifications@pothole-platform.local",
        enabled: bool = False,
    ):
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.use_tls = use_tls
        self.sender_email = sender_email
        self.enabled = enabled

    def send_notification(
        self,
        recipient_email: str,
        subject: str,
        body_text: str,
        body_html: Optional[str] = None,
        recipient_name: Optional[str] = None,
    ) -> NotificationDeliveryResult:
        if not self.enabled:
            logger.info(f"SMTP sending disabled by configuration. Suppressing dispatch to {recipient_email}.")
            return NotificationDeliveryResult(
                success=True,
                provider="smtp_disabled",
                message_id="disabled",
                timestamp=datetime.now(timezone.utc),
            )

        if not recipient_email or "@" not in recipient_email:
            return NotificationDeliveryResult(
                success=False,
                provider="smtp",
                error_message=f"Invalid recipient email address: {recipient_email}",
                timestamp=datetime.now(timezone.utc),
            )

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = self.sender_email
        msg["To"] = recipient_email

        part1 = MIMEText(body_text, "plain", "utf-8")
        msg.attach(part1)

        if body_html:
            part2 = MIMEText(body_html, "html", "utf-8")
            msg.attach(part2)

        try:
            with smtplib.SMTP(self.host, self.port, timeout=10) as server:
                if self.use_tls:
                    server.starttls()
                if self.username and self.password:
                    server.login(self.username, self.password)
                server.sendmail(self.sender_email, [recipient_email], msg.as_string())

            return NotificationDeliveryResult(
                success=True,
                provider="smtp",
                message_id=msg.get("Message-ID", "smtp_sent"),
                timestamp=datetime.now(timezone.utc),
            )
        except Exception as e:
            logger.error(f"SMTP delivery failed to {recipient_email}: {e}")
            return NotificationDeliveryResult(
                success=False,
                provider="smtp",
                error_message=str(e),
                timestamp=datetime.now(timezone.utc),
            )

    def is_healthy(self) -> bool:
        if not self.enabled:
            return True
        try:
            with smtplib.SMTP(self.host, self.port, timeout=5) as server:
                server.noop()
            return True
        except Exception:
            return False
