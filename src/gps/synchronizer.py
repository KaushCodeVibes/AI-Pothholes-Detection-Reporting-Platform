"""
GPS-to-Video Synchronization Engine
AI Pothole Detection & Government Escalation Platform — Phase 3

Implements:
- Nearest-timestamp matching
- Linear latitude/longitude interpolation (planar approximation suitable for intervals <= 5s)
- Angular interpolation for vehicle heading
- Strict safety bounds checking and unreliability markers
- Provisional heuristic confidence radius calculation & disclaimer
"""
from bisect import bisect_left
from datetime import datetime, timedelta, timezone
from math import radians, degrees, sin, cos, atan2
from typing import List, Optional, Tuple
import logging

from .models import GPSPoint, GPSMatchingResult, SyncStatus

logger = logging.getLogger(__name__)


def interpolate_heading(heading1: Optional[float], heading2: Optional[float], factor: float) -> Optional[float]:
    """
    Interpolate angles across the 0-360 degree boundary.
    """
    if heading1 is None or heading2 is None:
        return heading1 if heading1 is not None else heading2

    # Normalize difference to [-180, 180]
    diff = (heading2 - heading1 + 180.0) % 360.0 - 180.0
    interp = (heading1 + diff * factor) % 360.0
    return interp


class GPSSynchronizer:
    """
    Synchronizes video frame timestamps with GPS track points.
    """

    def __init__(
        self,
        gps_points: Optional[List[GPSPoint]] = None,
        video_start_time: Optional[datetime] = None,
        max_interpolation_gap_sec: float = 5.0,
        max_tolerance_sec: float = 2.0,
        default_gps_accuracy_m: float = 5.0,
        camera_lookahead_est_m: float = 7.0,
    ):
        """
        Args:
            gps_points: Sorted list of timezone-aware GPS fixes.
            video_start_time: Absolute recording start time of the video (timezone-aware).
            max_interpolation_gap_sec: Max allowed time gap between bounding GPS points (seconds).
            max_tolerance_sec: Max allowed tolerance for exact or nearest matching.
            default_gps_accuracy_m: Base GPS positional accuracy estimate for vehicle receiver.
            camera_lookahead_est_m: Estimated road lookahead distance between vehicle mount and typical defect.
        """
        self.gps_points = sorted(gps_points, key=lambda p: p.timestamp) if gps_points else []
        self.video_start_time = video_start_time
        self.max_interpolation_gap_sec = max_interpolation_gap_sec
        self.max_tolerance_sec = max_tolerance_sec
        self.default_gps_accuracy_m = default_gps_accuracy_m
        self.camera_lookahead_est_m = camera_lookahead_est_m

    def is_gps_available(self) -> bool:
        return bool(self.gps_points and self.video_start_time)

    def synchronize_frame(self, elapsed_sec: float) -> GPSMatchingResult:
        """
        Synchronize a frame at `elapsed_sec` from video start with the GPS track.
        """
        # Case 1: No GPS data or video start time
        if not self.gps_points or self.video_start_time is None:
            return GPSMatchingResult(
                latitude=None,
                longitude=None,
                altitude_m=None,
                speed_mps=None,
                heading_deg=None,
                sync_status=SyncStatus.NO_GPS_DATA,
                time_delta_sec=None,
                confidence_radius_m=None,
                notes="No GPS track or video start time provided for synchronization."
            )

        frame_time = self.video_start_time + timedelta(seconds=elapsed_sec)
        first_pt = self.gps_points[0]
        last_pt = self.gps_points[-1]

        # Case 2: Frame timestamp outside GPS track span
        if frame_time < first_pt.timestamp:
            delta = (first_pt.timestamp - frame_time).total_seconds()
            return GPSMatchingResult(
                latitude=None,
                longitude=None,
                altitude_m=None,
                speed_mps=None,
                heading_deg=None,
                sync_status=SyncStatus.TIME_OUT_OF_BOUNDS,
                time_delta_sec=delta,
                confidence_radius_m=None,
                notes=f"Frame timestamp is {delta:.2f}s prior to first GPS record ({first_pt.timestamp.isoformat()})."
            )

        if frame_time > last_pt.timestamp:
            delta = (frame_time - last_pt.timestamp).total_seconds()
            return GPSMatchingResult(
                latitude=None,
                longitude=None,
                altitude_m=None,
                speed_mps=None,
                heading_deg=None,
                sync_status=SyncStatus.TIME_OUT_OF_BOUNDS,
                time_delta_sec=delta,
                confidence_radius_m=None,
                notes=f"Frame timestamp is {delta:.2f}s after last GPS record ({last_pt.timestamp.isoformat()})."
            )

        # Binary search for frame_time position
        idx = bisect_left([p.timestamp for p in self.gps_points], frame_time)

        # Check for exact boundary hit
        if idx < len(self.gps_points) and self.gps_points[idx].timestamp == frame_time:
            pt = self.gps_points[idx]
            conf = (pt.hdop * 2.5 if pt.hdop else self.default_gps_accuracy_m) + self.camera_lookahead_est_m
            return GPSMatchingResult(
                latitude=pt.latitude,
                longitude=pt.longitude,
                altitude_m=pt.altitude_m,
                speed_mps=pt.speed_mps,
                heading_deg=pt.heading_deg,
                sync_status=SyncStatus.EXACT_MATCH,
                time_delta_sec=0.0,
                confidence_radius_m=conf,
                notes="Exact timestamp match with GPS receiver position. Note: Vehicle position != defect position."
            )

        p_before = self.gps_points[idx - 1]
        p_after = self.gps_points[idx]

        gap_sec = (p_after.timestamp - p_before.timestamp).total_seconds()

        # Check if gap between GPS fixes exceeds allowed threshold
        if gap_sec > self.max_interpolation_gap_sec:
            nearest_delta = min(
                (frame_time - p_before.timestamp).total_seconds(),
                (p_after.timestamp - frame_time).total_seconds()
            )
            return GPSMatchingResult(
                latitude=None,
                longitude=None,
                altitude_m=None,
                speed_mps=None,
                heading_deg=None,
                sync_status=SyncStatus.UNRELIABLE_DELTA,
                time_delta_sec=nearest_delta,
                confidence_radius_m=None,
                notes=f"GPS fix interval ({gap_sec:.2f}s) exceeds max interpolation threshold ({self.max_interpolation_gap_sec:.2f}s)."
            )

        # Linear interpolation factor
        fraction = (frame_time - p_before.timestamp).total_seconds() / gap_sec

        # Coordinates interpolation
        interp_lat = p_before.latitude + fraction * (p_after.latitude - p_before.latitude)
        interp_lon = p_before.longitude + fraction * (p_after.longitude - p_before.longitude)

        # Altitude
        interp_alt = None
        if p_before.altitude_m is not None and p_after.altitude_m is not None:
            interp_alt = p_before.altitude_m + fraction * (p_after.altitude_m - p_before.altitude_m)

        # Speed
        interp_speed = None
        if p_before.speed_mps is not None and p_after.speed_mps is not None:
            interp_speed = p_before.speed_mps + fraction * (p_after.speed_mps - p_before.speed_mps)

        # Heading
        interp_heading = interpolate_heading(p_before.heading_deg, p_after.heading_deg, fraction)

        # Confidence radius estimate
        # Combines base GPS receiver accuracy, interpolation time fraction, and camera lookahead
        base_acc = max(
            p_before.hdop * 2.5 if p_before.hdop else self.default_gps_accuracy_m,
            p_after.hdop * 2.5 if p_after.hdop else self.default_gps_accuracy_m
        )
        # Interpolation uncertainty increases with gap length
        interp_uncertainty = gap_sec * 0.5
        total_confidence_radius = base_acc + interp_uncertainty + self.camera_lookahead_est_m

        time_delta_nearest = min(
            (frame_time - p_before.timestamp).total_seconds(),
            (p_after.timestamp - frame_time).total_seconds()
        )

        return GPSMatchingResult(
            latitude=interp_lat,
            longitude=interp_lon,
            altitude_m=interp_alt,
            speed_mps=interp_speed,
            heading_deg=interp_heading,
            sync_status=SyncStatus.INTERPOLATED,
            time_delta_sec=time_delta_nearest,
            confidence_radius_m=total_confidence_radius,
            notes="Interpolated vehicle GPS position. Note: Vehicle position != defect position."
        )
