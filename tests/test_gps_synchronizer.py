"""
Unit tests for GPS Synchronization Engine
AI Pothole Detection & Government Escalation Platform — Phase 3
"""
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path

from src.gps.models import GPSPoint, SyncStatus
from src.gps.synchronizer import GPSSynchronizer, interpolate_heading
from src.gps.parsers import GPXGPSParser

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestGPSSynchronizer(unittest.TestCase):

    def setUp(self):
        self.gpx_path = FIXTURES_DIR / "synthetic_track.gpx"
        self.points = GPXGPSParser().parse(self.gpx_path)
        # Video starts at same time as track: 2026-11-19T10:00:00Z
        self.start_time = datetime(2026, 11, 19, 10, 0, 0, tzinfo=timezone.utc)
        self.synchronizer = GPSSynchronizer(
            gps_points=self.points,
            video_start_time=self.start_time,
            max_interpolation_gap_sec=5.0,
        )

    def test_no_gps_data_when_uninitialized(self):
        empty_sync = GPSSynchronizer(gps_points=[], video_start_time=None)
        res = empty_sync.synchronize_frame(1.0)
        self.assertEqual(res.sync_status, SyncStatus.NO_GPS_DATA)
        self.assertIsNone(res.latitude)
        self.assertIsNone(res.longitude)

    def test_exact_match(self):
        # 0.0s is exact match with first point
        res0 = self.synchronizer.synchronize_frame(0.0)
        self.assertEqual(res0.sync_status, SyncStatus.EXACT_MATCH)
        self.assertAlmostEqual(res0.latitude, 12.9715987, places=5)
        self.assertAlmostEqual(res0.longitude, 77.5945627, places=5)
        self.assertEqual(res0.time_delta_sec, 0.0)
        self.assertIsNotNone(res0.confidence_radius_m)
        self.assertIn("Vehicle position != defect position", res0.notes)

    def test_interpolated_match(self):
        # 1.0s is halfway between 10:00:00 and 10:00:02 (gap = 2.0s <= 5.0s)
        res1 = self.synchronizer.synchronize_frame(1.0)
        self.assertEqual(res1.sync_status, SyncStatus.INTERPOLATED)
        expected_lat = (12.9715987 + 12.9716623) / 2.0
        expected_lon = (77.5945627 + 77.5946263) / 2.0
        self.assertAlmostEqual(res1.latitude, expected_lat, places=6)
        self.assertAlmostEqual(res1.longitude, expected_lon, places=6)
        self.assertIsNotNone(res1.confidence_radius_m)
        self.assertIn("Vehicle position != defect position", res1.notes)

    def test_unreliable_delta_on_large_gap(self):
        # In synthetic fixture, between 10:00:10 and 10:00:18 there is an 8-second gap.
        # Max allowed interpolation gap is 5.0s.
        # At elapsed 14.0s (10:00:14), interpolation must be rejected as UNRELIABLE_DELTA.
        res = self.synchronizer.synchronize_frame(14.0)
        self.assertEqual(res.sync_status, SyncStatus.UNRELIABLE_DELTA)
        self.assertIsNone(res.latitude)
        self.assertIsNone(res.longitude)
        self.assertIn("exceeds max interpolation threshold", res.notes)

    def test_time_out_of_bounds_before_start(self):
        # Video started at 10:00:00, but frame is queried with negative offset or earlier start time
        early_sync = GPSSynchronizer(
            gps_points=self.points,
            video_start_time=self.start_time - timedelta(seconds=10),
        )
        # At elapsed 0s, frame time is 09:59:50 (before first GPS point at 10:00:00)
        res = early_sync.synchronize_frame(0.0)
        self.assertEqual(res.sync_status, SyncStatus.TIME_OUT_OF_BOUNDS)
        self.assertIsNone(res.latitude)

    def test_time_out_of_bounds_after_end(self):
        # Last point is at 10:00:25 (elapsed 25.0s)
        # Query at 30.0s
        res = self.synchronizer.synchronize_frame(30.0)
        self.assertEqual(res.sync_status, SyncStatus.TIME_OUT_OF_BOUNDS)
        self.assertIsNone(res.latitude)

    def test_heading_interpolation_wrap(self):
        # Interpolate between 350 deg and 10 deg (difference is +20 deg)
        interp = interpolate_heading(350.0, 10.0, 0.5)
        self.assertAlmostEqual(interp, 0.0, places=1)


if __name__ == "__main__":
    unittest.main()
