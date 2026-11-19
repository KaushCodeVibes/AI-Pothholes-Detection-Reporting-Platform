"""
End-to-End Pipeline Unit Tests
AI Pothole Detection & Government Escalation Platform — Phase 3
"""
import unittest
from datetime import datetime, timezone
from pathlib import Path
import json
import csv
import tempfile

from src.pipeline.video_pipeline import VideoProcessingPipeline
from src.video.extractor import ExtractionConfig
from tests.test_frame_extractor import create_synthetic_video

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestVideoPipeline(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.temp_path = Path(self.temp_dir.name)
        self.video_path = self.temp_path / "test_run.mp4"
        # 30 frames at 10 fps (3.0 seconds duration)
        create_synthetic_video(self.video_path, width=320, height=240, fps=10.0, num_frames=30)
        self.gpx_path = FIXTURES_DIR / "synthetic_track.gpx"
        self.pipeline = VideoProcessingPipeline(base_output_dir=self.temp_path / "processed")

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_pipeline_with_gps(self):
        start_time = datetime(2026, 11, 19, 10, 0, 0, tzinfo=timezone.utc)
        cfg = ExtractionConfig(sampling_interval_sec=1.0)  # 1.0s interval -> 3 frames (at 0.0s, 1.0s, 2.0s)

        summary = self.pipeline.process_video(
            video_path=self.video_path,
            gps_path=self.gpx_path,
            video_start_time=start_time,
            extraction_config=cfg,
        )

        self.assertEqual(summary["results"]["extracted_frames_count"], 3)
        self.assertEqual(summary["results"]["synchronized_with_coordinates_count"], 3)

        # Check files exist
        json_meta = Path(summary["output_artifacts"]["frames_metadata_json"])
        csv_meta = Path(summary["output_artifacts"]["frames_metadata_csv"])
        summary_json = Path(summary["output_artifacts"]["summary_json"])

        self.assertTrue(json_meta.exists())
        self.assertTrue(csv_meta.exists())
        self.assertTrue(summary_json.exists())

        # Verify JSON content
        with open(json_meta, "r", encoding="utf-8") as f:
            records = json.load(f)
        self.assertEqual(len(records), 3)

        # Frame 0: elapsed 0.0s -> exact match at 10:00:00
        self.assertEqual(records[0]["gps_sync_status"], "EXACT_MATCH")
        self.assertAlmostEqual(records[0]["latitude"], 12.9715987, places=5)
        self.assertIsNotNone(records[0]["gps_confidence_radius_m"])

        # Frame 1: elapsed 1.0s -> interpolated between 10:00:00 and 10:00:02
        self.assertEqual(records[1]["gps_sync_status"], "INTERPOLATED")
        self.assertIsNotNone(records[1]["latitude"])

        # Frame 2: elapsed 2.0s -> exact match at 10:00:02
        self.assertEqual(records[2]["gps_sync_status"], "EXACT_MATCH")

        # Verify CSV content matches
        with open(csv_meta, "r", encoding="utf-8") as f:
            csv_rows = list(csv.DictReader(f))
        self.assertEqual(len(csv_rows), 3)
        self.assertEqual(csv_rows[0]["frame_id"], records[0]["frame_id"])

    def test_pipeline_without_gps(self):
        # When no GPS track is provided, coordinates must be null and status must be NO_GPS_DATA
        cfg = ExtractionConfig(sampling_interval_sec=1.0)

        summary = self.pipeline.process_video(
            video_path=self.video_path,
            gps_path=None,
            video_start_time=None,
            extraction_config=cfg,
        )

        self.assertEqual(summary["results"]["extracted_frames_count"], 3)
        self.assertEqual(summary["results"]["synchronized_with_coordinates_count"], 0)
        self.assertEqual(summary["results"]["sync_status_breakdown"]["NO_GPS_DATA"], 3)
        self.assertIsNone(summary["results"]["geographical_bounds"])

        json_meta = Path(summary["output_artifacts"]["frames_metadata_json"])
        with open(json_meta, "r", encoding="utf-8") as f:
            records = json.load(f)

        for r in records:
            self.assertEqual(r["gps_sync_status"], "NO_GPS_DATA")
            self.assertIsNone(r["latitude"])
            self.assertIsNone(r["longitude"])
            self.assertIsNone(r["absolute_timestamp"])


if __name__ == "__main__":
    unittest.main()
