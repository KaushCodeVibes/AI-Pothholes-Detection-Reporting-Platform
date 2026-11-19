"""
Unit tests for Database Repository Layer
AI Pothole Detection & Government Escalation Platform — Phase 5
"""
import unittest
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.database.models import Base, Video, Frame, Track, Observation
from src.database.repository import PotholeRepository


class TestDatabaseRepository(unittest.TestCase):

    def setUp(self):
        self.engine = sa.create_engine("sqlite:///:memory:", echo=False)
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.session = self.Session()
        self.repo = PotholeRepository(self.session)

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def test_create_and_update_video(self):
        v_meta = {
            "video_id": "vid_repo_1",
            "file_name": "vid1.mp4",
            "file_path": "/data/vid1.mp4",
            "file_size_bytes": 500000,
            "width": 640,
            "height": 360,
            "fps": 25.0,
            "total_frames": 250,
            "duration_sec": 10.0,
            "fourcc": "h264",
        }
        v1 = self.repo.create_or_update_video(v_meta)
        self.session.commit()
        self.assertEqual(v1.video_id, "vid_repo_1")

        # Update total_frames
        v_meta["total_frames"] = 300
        v2 = self.repo.create_or_update_video(v_meta)
        self.session.commit()
        self.assertEqual(v2.id, v1.id)
        self.assertEqual(v2.total_frames, 300)

    def test_create_frame_with_and_without_gps(self):
        v = self.repo.create_or_update_video({
            "video_id": "vid_f_test",
            "file_name": "vid.mp4",
            "file_path": "/path/v.mp4",
            "file_size_bytes": 1000,
            "width": 640,
            "height": 360,
            "fps": 25.0,
            "total_frames": 100,
            "duration_sec": 4.0,
        })
        self.session.commit()

        # Frame 0: Without GPS
        f0_dict = {
            "frame_id": "vid_f_test_f000000",
            "frame_number": 0,
            "elapsed_time_sec": 0.0,
            "absolute_timestamp": None,
            "image_width": 640,
            "image_height": 360,
            "file_path": "/path/f0.jpg",
            "file_size_bytes": 5000,
            "latitude": None,
            "longitude": None,
            "gps_sync_status": "NO_GPS_DATA",
        }
        f0 = self.repo.create_or_update_frame(v.id, f0_dict)
        self.session.commit()
        self.assertEqual(f0.gps_observation.gps_sync_status, "NO_GPS_DATA")
        self.assertIsNone(f0.gps_observation.latitude)

        # Frame 1: With GPS
        f1_dict = {
            "frame_id": "vid_f_test_f000025",
            "frame_number": 25,
            "elapsed_time_sec": 1.0,
            "absolute_timestamp": "2026-11-19T10:00:01Z",
            "image_width": 640,
            "image_height": 360,
            "file_path": "/path/f1.jpg",
            "file_size_bytes": 5500,
            "latitude": 12.9716,
            "longitude": 77.5946,
            "altitude_m": 920.5,
            "speed_mps": 10.0,
            "heading_deg": 45.0,
            "gps_sync_status": "EXACT_MATCH",
            "gps_confidence_radius_m": 8.0,
        }
        f1 = self.repo.create_or_update_frame(v.id, f1_dict)
        self.session.commit()
        self.assertEqual(f1.gps_observation.gps_sync_status, "EXACT_MATCH")
        self.assertAlmostEqual(f1.gps_observation.latitude, 12.9716, places=4)

    def test_transaction_rollback_on_failure(self):
        # Insert a valid video
        self.repo.create_or_update_video({
            "video_id": "v_rollback_test",
            "file_name": "v.mp4",
            "file_path": "/v.mp4",
            "file_size_bytes": 100,
            "width": 640,
            "height": 360,
            "fps": 25.0,
            "total_frames": 10,
            "duration_sec": 1.0,
        })
        self.session.commit()

        # Simulate a failed transaction attempting invalid foreign key or duplicate key
        try:
            with self.session.begin_nested():
                # Attempt to create frame with non-existent video_id 99999
                # and duplicate frame_id
                f_invalid = Frame(
                    video_id=99999,
                    frame_id="invalid_frame",
                    frame_number=0,
                    elapsed_time_sec=0.0,
                    image_width=640,
                    image_height=360,
                    file_path="/inv.jpg",
                    file_size_bytes=100,
                )
                self.session.add(f_invalid)
                raise RuntimeError("Simulated failure during transaction")
        except RuntimeError:
            self.session.rollback()

        # DB must remain consistent
        queried_f = self.repo.get_frame_by_id("invalid_frame")
        self.assertIsNone(queried_f)


if __name__ == "__main__":
    unittest.main()
