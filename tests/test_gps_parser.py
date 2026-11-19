"""
Unit tests for GPS track parsers (GPX & CSV)
AI Pothole Detection & Government Escalation Platform — Phase 3
"""
import unittest
from datetime import datetime, timezone
from pathlib import Path
import tempfile

from src.gps.parsers import (
    GPXGPSParser,
    CSVGPSParser,
    load_gps_track,
    parse_iso_or_epoch_timestamp,
)
from src.gps.models import GPSPoint

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestGPSParsers(unittest.TestCase):

    def test_parse_iso_or_epoch_timestamp(self):
        # ISO with Z
        dt1 = parse_iso_or_epoch_timestamp("2026-11-19T10:00:00Z")
        self.assertEqual(dt1.tzinfo, timezone.utc)
        self.assertEqual(dt1.year, 2026)
        self.assertEqual(dt1.hour, 10)

        # ISO with offset
        dt2 = parse_iso_or_epoch_timestamp("2026-11-19T15:30:00+05:30")
        self.assertIsNotNone(dt2.tzinfo)

        # Epoch seconds
        dt3 = parse_iso_or_epoch_timestamp("1700000000")
        self.assertEqual(dt3.tzinfo, timezone.utc)

    def test_gpx_parser_synthetic_fixture(self):
        gpx_path = FIXTURES_DIR / "synthetic_track.gpx"
        self.assertTrue(gpx_path.exists(), f"Fixture missing: {gpx_path}")

        parser = GPXGPSParser()
        points = parser.parse(gpx_path)

        self.assertEqual(len(points), 10)
        # Verify first point
        p0 = points[0]
        self.assertAlmostEqual(p0.latitude, 12.9715987, places=5)
        self.assertAlmostEqual(p0.longitude, 77.5945627, places=5)
        self.assertAlmostEqual(p0.altitude_m, 920.5, places=1)
        self.assertAlmostEqual(p0.speed_mps, 10.0, places=1)
        self.assertAlmostEqual(p0.heading_deg, 45.0, places=1)
        self.assertAlmostEqual(p0.hdop, 1.1, places=1)

        # Verify sorted
        for i in range(len(points) - 1):
            self.assertLess(points[i].timestamp, points[i + 1].timestamp)

    def test_csv_parser_synthetic_fixture(self):
        csv_path = FIXTURES_DIR / "synthetic_track.csv"
        self.assertTrue(csv_path.exists(), f"Fixture missing: {csv_path}")

        parser = CSVGPSParser()
        points = parser.parse(csv_path)

        self.assertEqual(len(points), 10)
        p0 = points[0]
        self.assertAlmostEqual(p0.latitude, 12.9715987, places=5)
        self.assertAlmostEqual(p0.longitude, 77.5945627, places=5)
        self.assertAlmostEqual(p0.speed_mps, 10.0, places=1)

    def test_load_gps_track_auto_detect(self):
        gpx_points = load_gps_track(FIXTURES_DIR / "synthetic_track.gpx")
        csv_points = load_gps_track(FIXTURES_DIR / "synthetic_track.csv")
        self.assertEqual(len(gpx_points), len(csv_points))

    def test_unsupported_format_raises(self):
        with self.assertRaises(ValueError):
            load_gps_track("track.unknown_ext")

    def test_missing_file_raises(self):
        with self.assertRaises(FileNotFoundError):
            GPXGPSParser().parse("nonexistent_file.gpx")


if __name__ == "__main__":
    unittest.main()
