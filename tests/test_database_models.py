"""
Unit tests for Database Models & Schema Constraints
AI Pothole Detection & Government Escalation Platform — Phase 5
"""
import unittest
from datetime import datetime, timezone
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import IntegrityError

from src.database.models import (
    Base, Video, Frame, FrameGPS, DetectionRecord, Track, Observation,
    CandidateDuplicateGroup, CandidateDuplicateMember
)


class TestDatabaseModels(unittest.TestCase):

    def setUp(self):
        # Isolated in-memory SQLite database
        self.engine = sa.create_engine("sqlite:///:memory:", echo=False)
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.session = self.Session()

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def test_schema_table_names(self):
        inspector = sa.inspect(self.engine)
        tables = set(inspector.get_table_names())
        expected = {
            "videos", "frames", "frame_gps", "detections", "tracks",
            "observations", "candidate_duplicate_groups", "candidate_duplicate_group_members"
        }
        self.assertTrue(expected.issubset(tables), f"Missing tables: {expected - tables}")

    def test_video_creation_and_unique_constraint(self):
        v1 = Video(
            video_id="test_video_1",
            file_name="test_video_1.mp4",
            file_path="/data/test_video_1.mp4",
            file_size_bytes=1024000,
            width=640,
            height=360,
            fps=25.0,
            total_frames=500,
            duration_sec=20.0,
            fourcc="h264",
        )
        self.session.add(v1)
        self.session.commit()
        self.assertIsNotNone(v1.id)

        # Duplicate video_id must raise IntegrityError
        v2 = Video(
            video_id="test_video_1",
            file_name="dup.mp4",
            file_path="/data/dup.mp4",
            file_size_bytes=2000,
            width=640,
            height=360,
            fps=25.0,
            total_frames=10,
            duration_sec=1.0,
        )
        self.session.add(v2)
        with self.assertRaises(IntegrityError):
            self.session.commit()
        self.session.rollback()

    def test_frame_foreign_key_and_cascade(self):
        v = Video(
            video_id="vid_cascade",
            file_name="vid.mp4",
            file_path="/path/vid.mp4",
            file_size_bytes=1000,
            width=640,
            height=360,
            fps=25.0,
            total_frames=100,
            duration_sec=4.0,
        )
        self.session.add(v)
        self.session.commit()

        f = Frame(
            video_id=v.id,
            frame_id="vid_cascade_f000000",
            frame_number=0,
            elapsed_time_sec=0.0,
            image_width=640,
            image_height=360,
            file_path="/path/frames/f0.jpg",
            file_size_bytes=5000,
        )
        self.session.add(f)
        self.session.commit()

        # Delete video should cascade delete frame
        self.session.delete(v)
        self.session.commit()

        remaining_f = self.session.query(Frame).filter_by(frame_id="vid_cascade_f000000").first()
        self.assertIsNone(remaining_f)

    def test_location_governance_field_naming(self):
        # Verify that observation model has location fields clearly named with vehicle_
        obs = Observation(
            observation_id="obs_gov_01",
            video_id=1,
            track_id=1,
            global_track_id="vid_track_1",
            first_frame_id="f0",
            last_frame_id="f5",
            best_frame_id="f2",
            detection_count=5,
            first_timestamp_sec=0.0,
            last_timestamp_sec=0.5,
            duration_sec=0.5,
            avg_confidence=0.85,
            max_confidence=0.92,
            best_bbox_x1=10.0,
            best_bbox_y1=20.0,
            best_bbox_x2=80.0,
            best_bbox_y2=90.0,
            bbox_history_json="[]",
            gps_sync_statuses="NO_GPS_DATA",
            vehicle_observation_latitude=12.9716,
            vehicle_observation_longitude=77.5946,
            provisional_confidence_radius_m=10.5,
        )
        self.assertTrue(hasattr(obs, "vehicle_observation_latitude"))
        self.assertTrue(hasattr(obs, "vehicle_observation_longitude"))
        self.assertTrue(hasattr(obs, "provisional_confidence_radius_m"))
        self.assertIn("Vehicle position != exact road defect position", obs.safety_disclaimer)


if __name__ == "__main__":
    unittest.main()
