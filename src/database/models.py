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

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    frames: Mapped[List["Frame"]] = relationship("Frame", back_populates="video", cascade="all, delete-orphan")
    tracks: Mapped[List["Track"]] = relationship("Track", back_populates="video", cascade="all, delete-orphan")
    observations: Mapped[List["Observation"]] = relationship(
        "Observation", back_populates="video", cascade="all, delete-orphan"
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
