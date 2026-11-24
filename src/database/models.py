"""
SQLAlchemy 2.x Declarative Models & Schema Definitions
AI Pothole Detection & Government Escalation Platform — Phase 5

Tables:
1. videos
2. frames
3. frame_gps (Frame-level GPS positioning)
4. detections (Frame-level bounding boxes)
5. tracks (Within-video multi-object tracklets)
6. observations (Track-level pothole observations)
7. candidate_duplicate_groups (Spatial duplicate clusters)
8. candidate_duplicate_group_members (Cluster membership join table)

LOCATION GOVERNANCE RULE:
Vehicle GPS coordinates represent vehicle positions, NOT exact pothole defect coordinates.
All spatial columns and fields are strictly named with `vehicle_` or `candidate_` prefixes.
"""
from datetime import datetime
from enum import Enum
from typing import List, Optional
from sqlalchemy import (
    Integer, BigInteger, Float, String, Text, Boolean, DateTime,
    ForeignKey, UniqueConstraint, Index, func
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

from .types import SpatialPoint

DEFAULT_SAFETY_DISCLAIMER = (
    "Vehicle GPS observation location. Note: Vehicle position != exact road defect position. "
    "Confidence radius is provisional."
)


class Base(DeclarativeBase):
    """Declarative base class for all database models."""
    pass


class MonitoringLocation(Base):
    """
    Predefined municipal or jurisdictional road monitoring station / sector.

    CRITICAL GOVERNANCE RULES:
    1. Predefined database entries are user-managed only. No automated seed data.
    2. Monitoring locations establish the administrative jurisdiction and default
       assigned engineer/operator for dashcam surveys conducted in that sector.
    3. Monitoring location coordinates represent the station / sector reference point,
       not physical surveyed defect coordinates.
    """
    __tablename__ = "monitoring_locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    location_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Operator assignment mapping
    assigned_operator_name: Mapped[str] = mapped_column(String(128), nullable=False)
    assigned_operator_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    assigned_operator_email: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)
    assigned_operator_phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    jurisdiction: Mapped[str] = mapped_column(String(128), default="PUNE_MUNICIPAL_CORP", nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    videos: Mapped[List["Video"]] = relationship("Video", back_populates="location")
    complaints: Mapped[List["Complaint"]] = relationship("Complaint", back_populates="location")

    def __repr__(self) -> str:
        return f"<MonitoringLocation location_id='{self.location_id}' name='{self.name}' active={self.is_active}>"


class Operator(Base):
    """
    Municipal field operator or designated senior escalation recipient.
    """
    __tablename__ = "operators"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    operator_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    email: Mapped[str] = mapped_column(String(256), unique=True, index=True, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    designation: Mapped[str] = mapped_column(String(128), default="Field Officer", nullable=False)
    role: Mapped[str] = mapped_column(String(64), default="OPERATOR", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_senior: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    department: Mapped[str] = mapped_column(String(128), default="Roads & Infrastructure", nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String(128), default="PUNE_MUNICIPAL_CORP", nullable=False)
    assigned_locations_json: Mapped[Optional[str]] = mapped_column(Text, default="[]", nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<Operator id='{self.operator_id}' name='{self.name}' role='{self.role}' is_senior={self.is_senior}>"


class Video(Base):
    """Source dashcam video metadata."""
    __tablename__ = "videos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    video_id: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    file_name: Mapped[str] = mapped_column(String(256), nullable=False)
    file_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    width: Mapped[int] = mapped_column(Integer, nullable=False)
    height: Mapped[int] = mapped_column(Integer, nullable=False)
    fps: Mapped[float] = mapped_column(Float, nullable=False)
    total_frames: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_sec: Mapped[float] = mapped_column(Float, nullable=False)
    fourcc: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    annotated_video_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)

    # Optional Predefined Monitoring Location Association
    location_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("monitoring_locations.location_id", ondelete="SET NULL"), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    location: Mapped[Optional["MonitoringLocation"]] = relationship("MonitoringLocation", back_populates="videos")
    frames: Mapped[List["Frame"]] = relationship("Frame", back_populates="video", cascade="all, delete-orphan")
    tracks: Mapped[List["Track"]] = relationship("Track", back_populates="video", cascade="all, delete-orphan")
    observations: Mapped[List["Observation"]] = relationship(
        "Observation", back_populates="video", cascade="all, delete-orphan"
    )
    jobs: Mapped[List["VideoProcessingJob"]] = relationship(
        "VideoProcessingJob", back_populates="video", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Video id={self.id} video_id='{self.video_id}' duration={self.duration_sec:.1f}s>"


class Frame(Base):
    """Extracted video frame record."""
    __tablename__ = "frames"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    video_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False
    )
    frame_id: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    frame_number: Mapped[int] = mapped_column(Integer, nullable=False)
    elapsed_time_sec: Mapped[float] = mapped_column(Float, index=True, nullable=False)
    absolute_timestamp: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    image_width: Mapped[int] = mapped_column(Integer, nullable=False)
    image_height: Mapped[int] = mapped_column(Integer, nullable=False)
    file_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("video_id", "frame_number", name="uq_video_frame_number"),
        Index("ix_frames_video_elapsed", "video_id", "elapsed_time_sec"),
    )

    # Relationships
    video: Mapped["Video"] = relationship("Video", back_populates="frames")
    gps_observation: Mapped[Optional["FrameGPS"]] = relationship(
        "FrameGPS", back_populates="frame", uselist=False, cascade="all, delete-orphan"
    )
    detections: Mapped[List["DetectionRecord"]] = relationship(
        "DetectionRecord", back_populates="frame", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Frame id={self.id} frame_id='{self.frame_id}' elapsed={self.elapsed_time_sec:.2f}s>"


class FrameGPS(Base):
    """
    Frame-level GPS observation from synchronized track.
    
    SAFETY RULE: Location represents the vehicle receiver position at the frame's elapsed time.
    """
    __tablename__ = "frame_gps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    frame_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("frames.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    altitude_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    speed_mps: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    heading_deg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    gps_sync_status: Mapped[str] = mapped_column(String(32), index=True, default="NO_GPS_DATA", nullable=False)
    gps_time_delta_sec: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    provisional_confidence_radius_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vehicle_location_geom: Mapped[Optional[str]] = mapped_column(SpatialPoint(), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    frame: Mapped["Frame"] = relationship("Frame", back_populates="gps_observation")

    def __repr__(self) -> str:
        return f"<FrameGPS frame_id={self.frame_id} status='{self.gps_sync_status}'>"


class DetectionRecord(Base):
    """Bounding box detection on an individual video frame."""
    __tablename__ = "detections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    frame_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("frames.id", ondelete="CASCADE"), index=True, nullable=False
    )
    video_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False
    )
    frame_number: Mapped[int] = mapped_column(Integer, nullable=False)
    timestamp_sec: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_x1: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_y1: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_x2: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_y2: Mapped[float] = mapped_column(Float, nullable=False)
    confidence: Mapped[float] = mapped_column(Float, index=True, nullable=False)
    class_id: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    class_name: Mapped[str] = mapped_column(String(64), default="pothole", nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    frame: Mapped["Frame"] = relationship("Frame", back_populates="detections")
    video: Mapped["Video"] = relationship("Video")

    def __repr__(self) -> str:
        return f"<DetectionRecord id={self.id} frame_num={self.frame_number} conf={self.confidence:.2f}>"


class Track(Base):
    """Within-video multi-object tracklet maintaining ID consistency across frames."""
    __tablename__ = "tracks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    video_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False
    )
    track_id: Mapped[int] = mapped_column(Integer, nullable=False)
    global_track_id: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    first_frame_number: Mapped[int] = mapped_column(Integer, nullable=False)
    last_frame_number: Mapped[int] = mapped_column(Integer, nullable=False)
    detection_count: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_sec: Mapped[float] = mapped_column(Float, nullable=False)
    avg_confidence: Mapped[float] = mapped_column(Float, nullable=False)
    max_confidence: Mapped[float] = mapped_column(Float, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("video_id", "track_id", name="uq_video_track_id"),
    )

    video: Mapped["Video"] = relationship("Video", back_populates="tracks")
    observation: Mapped[Optional["Observation"]] = relationship("Observation", back_populates="track", uselist=False)

    def __repr__(self) -> str:
        return f"<Track id={self.id} global_id='{self.global_track_id}' detections={self.detection_count}>"


class Observation(Base):
    """
    Consolidated track-level pothole observation with provenance and vehicle GPS fixes.
    
    CRITICAL LOCATION GOVERNANCE:
    Coordinates represent the vehicle observation location, NOT the exact road defect location.
    """
    __tablename__ = "observations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    observation_id: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    video_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False
    )
    track_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("tracks.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    global_track_id: Mapped[str] = mapped_column(String(160), nullable=False)
    first_frame_id: Mapped[str] = mapped_column(String(160), nullable=False)
    last_frame_id: Mapped[str] = mapped_column(String(160), nullable=False)
    best_frame_id: Mapped[str] = mapped_column(String(160), nullable=False)
    detection_count: Mapped[int] = mapped_column(Integer, nullable=False)
    first_timestamp_sec: Mapped[float] = mapped_column(Float, nullable=False)
    last_timestamp_sec: Mapped[float] = mapped_column(Float, nullable=False)
    duration_sec: Mapped[float] = mapped_column(Float, nullable=False)
    avg_confidence: Mapped[float] = mapped_column(Float, nullable=False)
    max_confidence: Mapped[float] = mapped_column(Float, index=True, nullable=False)

    # Best bounding box coordinates (from highest confidence frame)
    best_bbox_x1: Mapped[float] = mapped_column(Float, nullable=False)
    best_bbox_y1: Mapped[float] = mapped_column(Float, nullable=False)
    best_bbox_x2: Mapped[float] = mapped_column(Float, nullable=False)
    best_bbox_y2: Mapped[float] = mapped_column(Float, nullable=False)

    bbox_history_json: Mapped[str] = mapped_column(Text, nullable=False)
    gps_sync_statuses: Mapped[str] = mapped_column(String(256), nullable=False)

    # Vehicle GPS observation position (Governance naming: vehicle_observation_*)
    vehicle_observation_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vehicle_observation_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vehicle_observation_altitude_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    provisional_confidence_radius_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vehicle_observation_geom: Mapped[Optional[str]] = mapped_column(SpatialPoint(), nullable=True)

    safety_disclaimer: Mapped[str] = mapped_column(
        Text,
        default=DEFAULT_SAFETY_DISCLAIMER,
        nullable=False
    )

    def __init__(self, **kw):
        if "safety_disclaimer" not in kw or kw["safety_disclaimer"] is None:
            kw["safety_disclaimer"] = DEFAULT_SAFETY_DISCLAIMER
        super().__init__(**kw)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    video: Mapped["Video"] = relationship("Video", back_populates="observations")
    track: Mapped["Track"] = relationship("Track", back_populates="observation")
    duplicate_memberships: Mapped[List["CandidateDuplicateMember"]] = relationship(
        "CandidateDuplicateMember", back_populates="observation", cascade="all, delete-orphan"
    )
    complaints: Mapped[List["Complaint"]] = relationship(
        "Complaint", back_populates="observation", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Observation id={self.id} obs_id='{self.observation_id}' conf={self.max_confidence:.2f}>"


class CandidateDuplicateGroup(Base):
    """
    Cluster of track observations proposed as candidate observations of the same defect.
    
    SAFETY RULE: Represents spatial proximity, not verified ground truth identity.
    """
    __tablename__ = "candidate_duplicate_groups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    group_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    member_count: Mapped[int] = mapped_column(Integer, nullable=False)
    is_cross_video: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    centroid_latitude: Mapped[float] = mapped_column(Float, nullable=False)
    centroid_longitude: Mapped[float] = mapped_column(Float, nullable=False)
    centroid_geom: Mapped[Optional[str]] = mapped_column(SpatialPoint(), nullable=True)
    max_pairwise_distance_m: Mapped[float] = mapped_column(Float, nullable=False)
    match_confidence: Mapped[str] = mapped_column(String(32), nullable=False)
    match_reason: Mapped[str] = mapped_column(Text, nullable=False)
    safety_disclaimer: Mapped[str] = mapped_column(
        Text,
        default="Candidate duplicate group based on vehicle observation proximity. Exact physical identity unverified without camera calibration or ground-truth survey.",
        nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    members: Mapped[List["CandidateDuplicateMember"]] = relationship(
        "CandidateDuplicateMember", back_populates="group", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<CandidateDuplicateGroup id={self.id} group_id='{self.group_id}' members={self.member_count}>"


class CandidateDuplicateMember(Base):
    """Membership join table linking an Observation to a CandidateDuplicateGroup."""
    __tablename__ = "candidate_duplicate_group_members"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    group_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("candidate_duplicate_groups.id", ondelete="CASCADE"), index=True, nullable=False
    )
    observation_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("observations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("group_id", "observation_id", name="uq_group_observation"),
    )

    group: Mapped["CandidateDuplicateGroup"] = relationship("CandidateDuplicateGroup", back_populates="members")
    observation: Mapped["Observation"] = relationship("Observation", back_populates="duplicate_memberships")

    def __repr__(self) -> str:
        return f"<CandidateDuplicateMember group_id={self.group_id} obs_id={self.observation_id}>"


# ==============================================================================
# PHASE 7: BACKGROUND JOBS, COMPLAINTS & ESCALATION MODELS
# ==============================================================================

class JobStatus(str, Enum):
    QUEUED = "QUEUED"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    RETRY_PENDING = "RETRY_PENDING"
    WAITING_FOR_MODEL = "WAITING_FOR_MODEL"


class ProcessingStage(str, Enum):
    PENDING = "PENDING"
    METADATA_INSPECTION = "METADATA_INSPECTION"
    FRAME_EXTRACTION = "FRAME_EXTRACTION"
    GPS_SYNCHRONIZATION = "GPS_SYNCHRONIZATION"
    YOLO_INFERENCE = "YOLO_INFERENCE"
    BYTE_TRACKING = "BYTE_TRACKING"
    OBSERVATION_GENERATION = "OBSERVATION_GENERATION"
    SPATIAL_DEDUPLICATION = "SPATIAL_DEDUPLICATION"
    PERSISTENCE = "PERSISTENCE"
    DONE = "DONE"
    ERROR = "ERROR"


class VideoProcessingJob(Base):
    """
    Tracks state and progress of background video processing pipelines.
    """
    __tablename__ = "video_processing_jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    job_id: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    video_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("videos.id", ondelete="CASCADE"), index=True, nullable=False
    )
    job_status: Mapped[str] = mapped_column(String(32), default=JobStatus.QUEUED.value, index=True, nullable=False)
    processing_stage: Mapped[str] = mapped_column(
        String(64), default=ProcessingStage.PENDING.value, index=True, nullable=False
    )
    progress_percentage: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    attempt_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    max_attempts: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(256), unique=True, index=True, nullable=False)
    
    last_error_code: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    safe_error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    duration_sec: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    parameters_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    video: Mapped["Video"] = relationship("Video", back_populates="jobs")

    def __repr__(self) -> str:
        return f"<VideoProcessingJob id={self.id} job_id='{self.job_id}' status='{self.job_status}' stage='{self.processing_stage}'>"


class ComplaintStatus(str, Enum):
    DRAFT = "DRAFT"
    PENDING_REVIEW = "PENDING_REVIEW"
    APPROVED = "APPROVED"
    READY_FOR_SUBMISSION = "READY_FOR_SUBMISSION"
    SUBMITTED = "SUBMITTED"
    ACKNOWLEDGED = "ACKNOWLEDGED"
    ESCALATION_PENDING = "ESCALATION_PENDING"
    ESCALATED = "ESCALATED"
    RESOLVED = "RESOLVED"
    REJECTED = "REJECTED"
    FAILED = "FAILED"


class ComplaintSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class Complaint(Base):
    """
    Formal government grievance/complaint record derived from a verified defect observation.
    
    GOVERNANCE POLICY:
    Human verification and approval is MANDATORY before official submission.
    Coordinates represent vehicle observation fixes, not verified defect positions.
    """
    __tablename__ = "complaints"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    observation_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("observations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    status: Mapped[str] = mapped_column(String(32), default=ComplaintStatus.DRAFT.value, index=True, nullable=False)
    severity: Mapped[str] = mapped_column(String(32), default=ComplaintSeverity.MEDIUM.value, nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_urls_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)

    # Location governance
    vehicle_observation_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vehicle_observation_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    provisional_confidence_radius_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    safety_disclaimer: Mapped[str] = mapped_column(Text, default=DEFAULT_SAFETY_DISCLAIMER, nullable=False)

    # Governance: Verified Officer & Jurisdiction Assignment (never fake/unverified)
    jurisdiction: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    assigned_officer_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    assigned_officer_name: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    assigned_officer_email: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)

    # Approval audit
    approval_status: Mapped[str] = mapped_column(String(32), default="PENDING", nullable=False)
    approved_by: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    approved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Lifecycle milestones (all UTC)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    acknowledged_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    acknowledged_by: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    acknowledgement_source: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    resolution_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # 24-hour escalation tracking
    escalation_deadline_utc: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), index=True, nullable=True)
    current_escalation_level: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    requires_manual_escalation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Optional Predefined Monitoring Location Association
    location_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("monitoring_locations.location_id", ondelete="SET NULL"), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    location: Mapped[Optional["MonitoringLocation"]] = relationship("MonitoringLocation", back_populates="complaints")
    observation: Mapped["Observation"] = relationship("Observation", back_populates="complaints")
    audit_logs: Mapped[List["ComplaintAuditLog"]] = relationship(
        "ComplaintAuditLog", back_populates="complaint", cascade="all, delete-orphan"
    )
    notifications: Mapped[List["NotificationLog"]] = relationship(
        "NotificationLog", back_populates="complaint", cascade="all, delete-orphan"
    )
    escalation_events: Mapped[List["EscalationEvent"]] = relationship(
        "EscalationEvent", back_populates="complaint", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Complaint id={self.id} complaint_id='{self.complaint_id}' status='{self.status}'>"


class ComplaintAuditLog(Base):
    """
    Immutable audit log recording every state transition and administrative action.
    """
    __tablename__ = "complaint_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaints.id", ondelete="CASCADE"), index=True, nullable=False
    )
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    from_status: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    to_status: Mapped[str] = mapped_column(String(32), nullable=False)
    actor: Mapped[str] = mapped_column(String(128), default="SYSTEM", nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="audit_logs")

    def __repr__(self) -> str:
        return f"<ComplaintAuditLog id={self.id} complaint_id={self.complaint_id} action='{self.action}'>"


class NotificationLog(Base):
    """
    Record of notification dispatches with idempotency and delivery tracking.
    """
    __tablename__ = "notification_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    notification_id: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    complaint_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaints.id", ondelete="CASCADE"), index=True, nullable=False
    )
    notification_type: Mapped[str] = mapped_column(String(64), nullable=False)
    recipient_email: Mapped[str] = mapped_column(String(256), nullable=False)
    recipient_name: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    subject: Mapped[str] = mapped_column(String(256), nullable=False)
    provider: Mapped[str] = mapped_column(String(32), default="mock", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="PENDING", nullable=False)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    idempotency_key: Mapped[str] = mapped_column(String(256), unique=True, index=True, nullable=False)
    sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="notifications")

    def __repr__(self) -> str:
        return f"<NotificationLog id={self.id} type='{self.notification_type}' status='{self.status}'>"


class EscalationEvent(Base):
    """
    Record of 24-hour escalation trigger events.
    """
    __tablename__ = "escalation_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    complaint_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaints.id", ondelete="CASCADE"), index=True, nullable=False
    )
    escalation_level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    deadline_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    triggered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    previous_officer_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    escalated_to_officer_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    escalation_status: Mapped[str] = mapped_column(String(64), default="DISPATCHED", nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="escalation_events")

    def __repr__(self) -> str:
        return f"<EscalationEvent id={self.id} level={self.escalation_level} status='{self.escalation_status}'>"

