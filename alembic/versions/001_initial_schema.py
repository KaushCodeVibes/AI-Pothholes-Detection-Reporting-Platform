"""Initial schema with PostGIS extension and 8 normalized tables

Revision ID: 001_initial_schema
Revises: 
Create Date: 2026-11-19 15:30:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from geoalchemy2 import Geometry

# revision identifiers, used by Alembic.
revision: str = "001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    is_postgres = bind.dialect.name == "postgresql"

    # 1. Enable PostGIS Extension on PostgreSQL
    if is_postgres:
        op.execute("CREATE EXTENSION IF NOT EXISTS postgis;")

    # Spatial column type definition
    spatial_col_type = Geometry("POINT", srid=4326, spatial_index=True) if is_postgres else sa.String(64)

    # 2. Table: videos
    op.create_table(
        "videos",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("video_id", sa.String(128), unique=True, index=True, nullable=False),
        sa.Column("file_name", sa.String(256), nullable=False),
        sa.Column("file_path", sa.String(1024), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("width", sa.Integer(), nullable=False),
        sa.Column("height", sa.Integer(), nullable=False),
        sa.Column("fps", sa.Float(), nullable=False),
        sa.Column("total_frames", sa.Integer(), nullable=False),
        sa.Column("duration_sec", sa.Float(), nullable=False),
        sa.Column("fourcc", sa.String(16), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
    )

    # 3. Table: frames
    op.create_table(
        "frames",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("video_id", sa.Integer(), sa.ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("frame_id", sa.String(160), unique=True, index=True, nullable=False),
        sa.Column("frame_number", sa.Integer(), nullable=False),
        sa.Column("elapsed_time_sec", sa.Float(), index=True, nullable=False),
        sa.Column("absolute_timestamp", sa.DateTime(timezone=True), nullable=True),
        sa.Column("image_width", sa.Integer(), nullable=False),
        sa.Column("image_height", sa.Integer(), nullable=False),
        sa.Column("file_path", sa.String(1024), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("video_id", "frame_number", name="uq_video_frame_number"),
    )
    op.create_index("ix_frames_video_elapsed", "frames", ["video_id", "elapsed_time_sec"])

    # 4. Table: frame_gps
    op.create_table(
        "frame_gps",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("frame_id", sa.Integer(), sa.ForeignKey("frames.id", ondelete="CASCADE"), unique=True, nullable=False),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("altitude_m", sa.Float(), nullable=True),
        sa.Column("speed_mps", sa.Float(), nullable=True),
        sa.Column("heading_deg", sa.Float(), nullable=True),
        sa.Column("gps_sync_status", sa.String(32), index=True, default="NO_GPS_DATA", nullable=False),
        sa.Column("gps_time_delta_sec", sa.Float(), nullable=True),
        sa.Column("provisional_confidence_radius_m", sa.Float(), nullable=True),
        sa.Column("vehicle_location_geom", spatial_col_type, nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 5. Table: detections
    op.create_table(
        "detections",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("frame_id", sa.Integer(), sa.ForeignKey("frames.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("video_id", sa.Integer(), sa.ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("frame_number", sa.Integer(), nullable=False),
        sa.Column("timestamp_sec", sa.Float(), nullable=False),
        sa.Column("bbox_x1", sa.Float(), nullable=False),
        sa.Column("bbox_y1", sa.Float(), nullable=False),
        sa.Column("bbox_x2", sa.Float(), nullable=False),
        sa.Column("bbox_y2", sa.Float(), nullable=False),
        sa.Column("confidence", sa.Float(), index=True, nullable=False),
        sa.Column("class_id", sa.Integer(), default=0, nullable=False),
        sa.Column("class_name", sa.String(64), default="pothole", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 6. Table: tracks
    op.create_table(
        "tracks",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("video_id", sa.Integer(), sa.ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("track_id", sa.Integer(), nullable=False),
        sa.Column("global_track_id", sa.String(160), unique=True, index=True, nullable=False),
        sa.Column("first_frame_number", sa.Integer(), nullable=False),
        sa.Column("last_frame_number", sa.Integer(), nullable=False),
        sa.Column("detection_count", sa.Integer(), nullable=False),
        sa.Column("duration_sec", sa.Float(), nullable=False),
        sa.Column("avg_confidence", sa.Float(), nullable=False),
        sa.Column("max_confidence", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("video_id", "track_id", name="uq_video_track_id"),
    )

    # 7. Table: observations
    op.create_table(
        "observations",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("observation_id", sa.String(160), unique=True, index=True, nullable=False),
        sa.Column("video_id", sa.Integer(), sa.ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("track_id", sa.Integer(), sa.ForeignKey("tracks.id", ondelete="CASCADE"), unique=True, nullable=False),
        sa.Column("global_track_id", sa.String(160), nullable=False),
        sa.Column("first_frame_id", sa.String(160), nullable=False),
        sa.Column("last_frame_id", sa.String(160), nullable=False),
        sa.Column("best_frame_id", sa.String(160), nullable=False),
        sa.Column("detection_count", sa.Integer(), nullable=False),
        sa.Column("first_timestamp_sec", sa.Float(), nullable=False),
        sa.Column("last_timestamp_sec", sa.Float(), nullable=False),
        sa.Column("duration_sec", sa.Float(), nullable=False),
        sa.Column("avg_confidence", sa.Float(), nullable=False),
        sa.Column("max_confidence", sa.Float(), index=True, nullable=False),
        sa.Column("best_bbox_x1", sa.Float(), nullable=False),
        sa.Column("best_bbox_y1", sa.Float(), nullable=False),
        sa.Column("best_bbox_x2", sa.Float(), nullable=False),
        sa.Column("best_bbox_y2", sa.Float(), nullable=False),
        sa.Column("bbox_history_json", sa.Text(), nullable=False),
        sa.Column("gps_sync_statuses", sa.String(256), nullable=False),
        sa.Column("vehicle_observation_latitude", sa.Float(), nullable=True),
        sa.Column("vehicle_observation_longitude", sa.Float(), nullable=True),
        sa.Column("vehicle_observation_altitude_m", sa.Float(), nullable=True),
        sa.Column("provisional_confidence_radius_m", sa.Float(), nullable=True),
        sa.Column("vehicle_observation_geom", spatial_col_type, nullable=True),
        sa.Column("safety_disclaimer", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 8. Table: candidate_duplicate_groups
    op.create_table(
        "candidate_duplicate_groups",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("group_id", sa.String(64), unique=True, index=True, nullable=False),
        sa.Column("member_count", sa.Integer(), nullable=False),
        sa.Column("is_cross_video", sa.Boolean(), default=False, nullable=False),
        sa.Column("centroid_latitude", sa.Float(), nullable=False),
        sa.Column("centroid_longitude", sa.Float(), nullable=False),
        sa.Column("centroid_geom", spatial_col_type, nullable=True),
        sa.Column("max_pairwise_distance_m", sa.Float(), nullable=False),
        sa.Column("match_confidence", sa.String(32), nullable=False),
        sa.Column("match_reason", sa.Text(), nullable=False),
        sa.Column("safety_disclaimer", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 9. Table: candidate_duplicate_group_members
    op.create_table(
        "candidate_duplicate_group_members",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("group_id", sa.Integer(), sa.ForeignKey("candidate_duplicate_groups.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("observation_id", sa.Integer(), sa.ForeignKey("observations.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("group_id", "observation_id", name="uq_group_observation"),
    )


def downgrade() -> None:
    op.drop_table("candidate_duplicate_group_members")
    op.drop_table("candidate_duplicate_groups")
    op.drop_table("observations")
    op.drop_table("tracks")
    op.drop_table("detections")
    op.drop_table("frame_gps")
    op.drop_table("frames")
    op.drop_table("videos")
