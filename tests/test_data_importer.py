"""
Unit tests for Idempotent Data Importer
AI Pothole Detection & Government Escalation Platform — Phase 5
"""
import unittest
from pathlib import Path
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.database.models import (
    Base, Video, Frame, FrameGPS, DetectionRecord, Track, Observation
)
from src.database.importer import PotholeDataImporter

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestDataImporter(unittest.TestCase):

    def setUp(self):
        self.engine = sa.create_engine("sqlite:///:memory:", echo=False)
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.session = self.Session()
        self.processed_dir = PROJECT_ROOT / "data" / "processed"

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def test_import_processed_data_and_verify_counts(self):
        importer = PotholeDataImporter(session=self.session, processed_dir=self.processed_dir)
        stats = importer.import_all()

        # Check return stats
        self.assertEqual(stats["videos"]["imported"], 3)
        self.assertEqual(stats["frames"]["imported"], 56)
        self.assertEqual(stats["detections"]["imported"], 26)
        self.assertEqual(stats["tracks"]["imported"], 6)
        self.assertEqual(stats["observations"]["imported"], 6)
        self.assertEqual(stats["videos"]["failed"], 0)
        self.assertEqual(stats["frames"]["failed"], 0)

        # Query database tables directly to verify record counts
        video_count = self.session.query(Video).count()
        frame_count = self.session.query(Frame).count()
        gps_count = self.session.query(FrameGPS).count()
        det_count = self.session.query(DetectionRecord).count()
        track_count = self.session.query(Track).count()
        obs_count = self.session.query(Observation).count()

        self.assertEqual(video_count, 3)
        self.assertEqual(frame_count, 56)
        self.assertEqual(gps_count, 56)
        self.assertEqual(det_count, 26)
        self.assertEqual(track_count, 6)
        self.assertEqual(obs_count, 6)

        # Verify GPS preservation: all 6 observations preserved with None coordinates
        for obs in self.session.query(Observation).all():
            self.assertIsNone(obs.vehicle_observation_latitude)
            self.assertIn("NO_GPS_DATA", obs.gps_sync_statuses)

    def test_idempotent_import_second_run(self):
        importer = PotholeDataImporter(session=self.session, processed_dir=self.processed_dir)
        # Run 1
        importer.import_all()

        # Run 2 (re-import same data)
        stats2 = importer.import_all()

        # In run 2, new imports must be 0 and existing records updated
        self.assertEqual(stats2["videos"]["imported"], 0)
        self.assertEqual(stats2["videos"]["updated"], 3)
        self.assertEqual(stats2["frames"]["imported"], 0)
        self.assertEqual(stats2["frames"]["updated"], 56)
        self.assertEqual(stats2["tracks"]["imported"], 0)
        self.assertEqual(stats2["tracks"]["updated"], 6)
        self.assertEqual(stats2["observations"]["imported"], 0)
        self.assertEqual(stats2["observations"]["updated"], 6)

        # Total counts must not have multiplied
        self.assertEqual(self.session.query(Video).count(), 3)
        self.assertEqual(self.session.query(Frame).count(), 56)
        self.assertEqual(self.session.query(Track).count(), 6)
        self.assertEqual(self.session.query(Observation).count(), 6)


if __name__ == "__main__":
    unittest.main()
