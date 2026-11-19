"""
GPS Data Models and Synchronization Status Definitions
AI Pothole Detection & Government Escalation Platform — Phase 3
"""
from dataclasses import dataclass, asdict
from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any


class SyncStatus(str, Enum):
    """
    Standardized status of GPS coordinate association with a video frame.
    
    EXACT_MATCH: Frame timestamp matches a GPS point within tight epsilon (<= 0.05s).
    INTERPOLATED: Coordinates calculated via linear interpolation between two valid GPS fixes.
    TIME_OUT_OF_BOUNDS: Frame timestamp falls before first GPS point or after last GPS point.
    UNRELIABLE_DELTA: Gap between bounding GPS points exceeds maximum allowed threshold.
    NO_GPS_DATA: No GPS track was provided, or GPS track file is empty.
    """
    EXACT_MATCH = "EXACT_MATCH"
    INTERPOLATED = "INTERPOLATED"
    TIME_OUT_OF_BOUNDS = "TIME_OUT_OF_BOUNDS"
    UNRELIABLE_DELTA = "UNRELIABLE_DELTA"
    NO_GPS_DATA = "NO_GPS_DATA"


@dataclass(frozen=True)
class GPSPoint:
    """
    Single discrete GPS fix from a tracker (GPX, NMEA, CSV).
    All timestamps must be timezone-aware (recommended UTC).
    """
    timestamp: datetime
    latitude: float
    longitude: float
    altitude_m: Optional[float] = None
    speed_mps: Optional[float] = None
    heading_deg: Optional[float] = None
    hdop: Optional[float] = None

    def __post_init__(self):
        if not (-90.0 <= self.latitude <= 90.0):
            raise ValueError(f"Latitude out of bounds [-90, 90]: {self.latitude}")
        if not (-180.0 <= self.longitude <= 180.0):
            raise ValueError(f"Longitude out of bounds [-180, 180]: {self.longitude}")
        if self.timestamp.tzinfo is None:
            raise ValueError("GPSPoint timestamp must be timezone-aware.")

    def to_dict(self) -> Dict[str, Any]:
        return {
            "timestamp": self.timestamp.isoformat(),
            "latitude": self.latitude,
            "longitude": self.longitude,
            "altitude_m": self.altitude_m,
            "speed_mps": self.speed_mps,
            "heading_deg": self.heading_deg,
            "hdop": self.hdop,
        }


@dataclass
class GPSMatchingResult:
    """
    Output of matching a video frame to GPS trajectory.
    
    CRITICAL SAFETY RULE:
    Vehicle GPS coordinates must NEVER be presented as the exact location of a pothole defect.
    A confidence radius (estimated uncertainty in meters) reflects camera distance and GPS accuracy.
    """
    latitude: Optional[float]
    longitude: Optional[float]
    altitude_m: Optional[float]
    speed_mps: Optional[float]
    heading_deg: Optional[float]
    sync_status: SyncStatus
    time_delta_sec: Optional[float] = None
    confidence_radius_m: Optional[float] = None
    notes: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "latitude": round(self.latitude, 7) if self.latitude is not None else None,
            "longitude": round(self.longitude, 7) if self.longitude is not None else None,
            "altitude_m": round(self.altitude_m, 2) if self.altitude_m is not None else None,
            "speed_mps": round(self.speed_mps, 2) if self.speed_mps is not None else None,
            "heading_deg": round(self.heading_deg, 2) if self.heading_deg is not None else None,
            "sync_status": self.sync_status.value,
            "time_delta_sec": round(self.time_delta_sec, 4) if self.time_delta_sec is not None else None,
            "confidence_radius_m": round(self.confidence_radius_m, 2) if self.confidence_radius_m is not None else None,
            "notes": self.notes,
        }
