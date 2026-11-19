"""Phase 7: Video processing jobs, complaints, notifications and escalation events

Revision ID: 002_phase7_worker_and_escalation
Revises: 001_initial_schema
Create Date: 2026-11-19 16:15:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "002_phase7_worker_and_escalation"
down_revision: Union[str, None] = "001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. video_processing_jobs
    op.create_table(
        "video_processing_jobs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("job_id", sa.String(128), nullable=False),
        sa.Column("video_id", sa.Integer(), nullable=False),
        sa.Column("job_status", sa.String(32), server_default="QUEUED", nullable=False),
        sa.Column("processing_stage", sa.String(64), server_default="PENDING", nullable=False),
        sa.Column("progress_percentage", sa.Float(), server_default="0.0", nullable=False),
        sa.Column("attempt_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("max_attempts", sa.Integer(), server_default="3", nullable=False),
        sa.Column("idempotency_key", sa.String(256), nullable=False),
        sa.Column("last_error_code", sa.String(64), nullable=True),
        sa.Column("safe_error_message", sa.Text(), nullable=True),
        sa.Column("duration_sec", sa.Float(), nullable=True),
        sa.Column("parameters_json", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["video_id"], ["videos.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("job_id"),
        sa.UniqueConstraint("idempotency_key"),
    )
    op.create_index("ix_video_processing_jobs_job_id", "video_processing_jobs", ["job_id"])
    op.create_index("ix_video_processing_jobs_video_id", "video_processing_jobs", ["video_id"])
    op.create_index("ix_video_processing_jobs_status", "video_processing_jobs", ["job_status"])

    # 2. complaints
    op.create_table(
        "complaints",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("complaint_id", sa.String(128), nullable=False),
        sa.Column("observation_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(32), server_default="DRAFT", nullable=False),
        sa.Column("severity", sa.String(32), server_default="MEDIUM", nullable=False),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("evidence_urls_json", sa.Text(), server_default="[]", nullable=False),
        sa.Column("vehicle_observation_latitude", sa.Float(), nullable=True),
        sa.Column("vehicle_observation_longitude", sa.Float(), nullable=True),
        sa.Column("provisional_confidence_radius_m", sa.Float(), nullable=True),
        sa.Column("safety_disclaimer", sa.Text(), nullable=False),
        sa.Column("jurisdiction", sa.String(128), nullable=True),
        sa.Column("assigned_officer_id", sa.String(64), nullable=True),
        sa.Column("assigned_officer_name", sa.String(128), nullable=True),
        sa.Column("assigned_officer_email", sa.String(256), nullable=True),
        sa.Column("approval_status", sa.String(32), server_default="PENDING", nullable=False),
        sa.Column("approved_by", sa.String(128), nullable=True),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("acknowledged_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("acknowledged_by", sa.String(128), nullable=True),
        sa.Column("acknowledgement_source", sa.String(64), nullable=True),
        sa.Column("resolution_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("escalation_deadline_utc", sa.DateTime(timezone=True), nullable=True),
        sa.Column("current_escalation_level", sa.Integer(), server_default="0", nullable=False),
        sa.Column("requires_manual_escalation", sa.Boolean(), server_default="0", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["observation_id"], ["observations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("complaint_id"),
    )
    op.create_index("ix_complaints_complaint_id", "complaints", ["complaint_id"])
    op.create_index("ix_complaints_observation_id", "complaints", ["observation_id"])
    op.create_index("ix_complaints_status", "complaints", ["status"])
    op.create_index("ix_complaints_escalation_deadline", "complaints", ["escalation_deadline_utc"])

    # 3. complaint_audit_logs
    op.create_table(
        "complaint_audit_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(64), nullable=False),
        sa.Column("from_status", sa.String(32), nullable=True),
        sa.Column("to_status", sa.String(32), nullable=False),
        sa.Column("actor", sa.String(128), server_default="SYSTEM", nullable=False),
        sa.Column("details", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_complaint_audit_logs_complaint_id", "complaint_audit_logs", ["complaint_id"])

    # 4. notification_logs
    op.create_table(
        "notification_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("notification_id", sa.String(128), nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("notification_type", sa.String(64), nullable=False),
        sa.Column("recipient_email", sa.String(256), nullable=False),
        sa.Column("recipient_name", sa.String(128), nullable=True),
        sa.Column("subject", sa.String(256), nullable=False),
        sa.Column("provider", sa.String(32), server_default="mock", nullable=False),
        sa.Column("status", sa.String(32), server_default="PENDING", nullable=False),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("idempotency_key", sa.String(256), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("notification_id"),
        sa.UniqueConstraint("idempotency_key"),
    )
    op.create_index("ix_notification_logs_notification_id", "notification_logs", ["notification_id"])
    op.create_index("ix_notification_logs_complaint_id", "notification_logs", ["complaint_id"])

    # 5. escalation_events
    op.create_table(
        "escalation_events",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("event_id", sa.String(128), nullable=False),
        sa.Column("complaint_id", sa.Integer(), nullable=False),
        sa.Column("escalation_level", sa.Integer(), server_default="1", nullable=False),
        sa.Column("deadline_utc", sa.DateTime(timezone=True), nullable=False),
        sa.Column("triggered_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("previous_officer_id", sa.String(64), nullable=True),
        sa.Column("escalated_to_officer_id", sa.String(64), nullable=True),
        sa.Column("escalation_status", sa.String(64), server_default="DISPATCHED", nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["complaint_id"], ["complaints.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("event_id"),
    )
    op.create_index("ix_escalation_events_event_id", "escalation_events", ["event_id"])
    op.create_index("ix_escalation_events_complaint_id", "escalation_events", ["complaint_id"])


def downgrade() -> None:
    op.drop_table("escalation_events")
    op.drop_table("notification_logs")
    op.drop_table("complaint_audit_logs")
    op.drop_table("complaints")
    op.drop_table("video_processing_jobs")
