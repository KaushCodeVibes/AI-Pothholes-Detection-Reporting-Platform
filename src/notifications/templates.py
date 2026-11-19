"""
Notification Email Templates & Builders
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from typing import Tuple, Optional


def render_initial_complaint_email(
    complaint_id: str,
    title: str,
    description: str,
    severity: str,
    latitude: Optional[float],
    longitude: Optional[float],
    confidence_radius_m: Optional[float],
    safety_disclaimer: str,
    recipient_name: Optional[str] = None,
) -> Tuple[str, str, str]:
    """
    Generate subject, plaintext, and HTML email for official complaint dispatch.
    """
    subject = f"[{severity.upper()}] Road Defect Grievance #{complaint_id}: {title}"
    name_greeting = f"Dear {recipient_name}," if recipient_name else "Dear Authorized Officer,"

    lat_str = f"{latitude:.6f}" if latitude is not None else "N/A"
    lon_str = f"{longitude:.6f}" if longitude is not None else "N/A"
    radius_str = f"+/- {confidence_radius_m:.1f} meters" if confidence_radius_m is not None else "Unspecified"

    text_body = f"""{name_greeting}

A road surface defect has been detected, verified, and officially submitted for municipal review.

Complaint ID: {complaint_id}
Title: {title}
Severity: {severity.upper()}
Description: {description}

--- LOCATION GOVERNANCE TELEMETRY ---
Vehicle Observation Coordinates: Lat {lat_str}, Lon {lon_str}
Provisional Uncertainty Radius: {radius_str}
Governance Notice: {safety_disclaimer}

--- ACTION REQUIRED (24-HOUR SLA) ---
This notice requires explicit officer acknowledgement within 24 hours of dispatch.
Unacknowledged complaints will automatically trigger executive escalation.

To acknowledge receipt, please use the official portal or dispatch system.

Government Escalation & Defect Monitoring Platform
"""

    html_body = f"""<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #c0392b;">Road Defect Grievance Notification</h2>
    <p>{name_greeting}</p>
    <p>A road defect has been verified and submitted for action.</p>
    
    <table style="border-collapse: collapse; width: 100%; max-width: 600px; margin: 15px 0;">
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Complaint ID</td><td style="padding: 8px; border: 1px solid #ddd;">{complaint_id}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Severity</td><td style="padding: 8px; border: 1px solid #ddd; color: #c0392b; font-weight: bold;">{severity.upper()}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Title</td><td style="padding: 8px; border: 1px solid #ddd;">{title}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Vehicle Observation Fix</td><td style="padding: 8px; border: 1px solid #ddd;">Lat {lat_str}, Lon {lon_str} ({radius_str})</td></tr>
    </table>

    <div style="background-color: #fcf8e3; border: 1px solid #faebcc; padding: 12px; margin: 15px 0; border-radius: 4px;">
        <strong>Safety & Governance Notice:</strong><br/>
        <em>{safety_disclaimer}</em>
    </div>

    <div style="background-color: #f2dede; border: 1px solid #ebccd1; padding: 12px; margin: 15px 0; border-radius: 4px; color: #a94442;">
        <strong>24-Hour SLA Reminder:</strong><br/>
        This grievance requires explicit officer acknowledgement within 24 hours. Unacknowledged complaints will escalate automatically.
    </div>

    <p style="font-size: 0.85em; color: #777;">Government Escalation & Road Safety Platform</p>
</body>
</html>"""

    return subject, text_body, html_body


def render_escalation_email(
    complaint_id: str,
    title: str,
    severity: str,
    escalation_level: int,
    original_officer_name: Optional[str],
    deadline_utc_iso: str,
    safety_disclaimer: str,
    recipient_name: Optional[str] = None,
) -> Tuple[str, str, str]:
    """
    Generate subject and body for an overdue 24-hour escalation alert.
    """
    subject = f"[ESCALATION LEVEL {escalation_level}] Overdue Grievance #{complaint_id} ({severity.upper()})"
    name_greeting = f"Dear {recipient_name}," if recipient_name else "Dear Executive Officer,"
    prev_officer = original_officer_name or "Assigned Officer"

    text_body = f"""{name_greeting}

ALERT: An official road defect grievance has exceeded its 24-hour acknowledgement deadline without officer response.

Escalation Level: Level {escalation_level}
Complaint ID: {complaint_id}
Defect Title: {title}
Severity: {severity.upper()}
Previously Assigned: {prev_officer}
Expired Deadline (UTC): {deadline_utc_iso}

Governance Notice:
{safety_disclaimer}

IMMEDIATE ACTION REQUIRED:
Please review this unacknowledged grievance and confirm department dispatch.

Government Escalation & Road Safety Platform
"""

    html_body = f"""<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #d9534f;">Executive Escalation Notice — Level {escalation_level}</h2>
    <p>{name_greeting}</p>
    <p>The following road grievance has exceeded the 24-hour acknowledgement SLA without response from {prev_officer}.</p>
    
    <table style="border-collapse: collapse; width: 100%; max-width: 600px; margin: 15px 0;">
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Complaint ID</td><td style="padding: 8px; border: 1px solid #ddd;">{complaint_id}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Severity</td><td style="padding: 8px; border: 1px solid #ddd; color: #d9534f; font-weight: bold;">{severity.upper()}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Original Officer</td><td style="padding: 8px; border: 1px solid #ddd;">{prev_officer}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Expired Deadline</td><td style="padding: 8px; border: 1px solid #ddd;">{deadline_utc_iso}</td></tr>
    </table>

    <div style="background-color: #fcf8e3; border: 1px solid #faebcc; padding: 12px; margin: 15px 0; border-radius: 4px;">
        <strong>Safety & Governance Notice:</strong><br/>
        <em>{safety_disclaimer}</em>
    </div>

    <p style="font-size: 0.85em; color: #777;">Government Escalation & Road Safety Platform</p>
</body>
</html>"""

    return subject, text_body, html_body
