"""
Unit & Integration Tests for Frames, Detections, Tracks, Observations & Duplicates APIs
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime, timezone
import json
import shutil
import tempfile
import unittest
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.api.main import create_app
from src.api.dependencies import get_db, get_storage_service
from src.database.models import (
    Base,
    Video,
    Frame,
    FrameGPS,
    DetectionRecord,
    Track,
    Observation,
    CandidateDuplicateGroup,
    CandidateDuplicateMember,
)
from src.database.repository import PotholeRepository
from src.storage.local import LocalFilesystemStorage


class TestEntityAPIs(unittest.TestCase):

    def setUp(self):
        self.engine = sa.create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=sa.pool.StaticPool,
            echo=False,
        )
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)

        self.temp_storage_dir = tempfile.mkdtemp()
        self.storage = LocalFilesystemStorage(root_dir=self.temp_storage_dir)

        # Seed test data
        self.seed_database()

        self.app = create_app()

        def override_get_db():
            session = self.Session()
            try:
                yield session
                session.commit()
            except Exception:
                session.rollback()
                raise
            finally:
                session.close()

        def override_get_storage():
            return self.storage

        self.app.dependency_overrides[get_db] = override_get_db
        self.app.dependency_overrides[get_storage_service] = override_get_storage
        self.client = TestClient(self.app)

    def tearDown(self):
        self.engine.dispose()
        shutil.rmtree(self.temp_storage_dir, ignore_errors=True)

    def seed_database(self):
        with self.Session() as session:
            repo = PotholeRepository(session)

            # 1. Video
            v = repo.create_or_update_video({
                "video_id": "test_vid_1",
                "file_name": "test_vid_1.mp4",
                "file_path": "videos/test_vid_1/test_vid_1.mp4",
                "file_size_bytes": 1024000,
                "width": 1280,
                "height": 720,
                "fps": 30.0,
                "total_frames": 300,
                "duration_sec": 10.0,
                "fourcc": "avc1",
            })

            # 2. Frames & GPS
            f1 = repo.create_or_update_frame(v.id, {
                "frame_id": "test_vid_1_f000001",
                "frame_number": 1,
                "elapsed_time_sec": 0.033,
                "absolute_timestamp": datetime.now(timezone.utc).isoformat(),
                "image_width": 1280,
                "image_height": 720,
                "file_path": "frames/test_vid_1/test_vid_1_f000001.jpg",
                "file_size_bytes": 45000,
                "latitude": 18.5204,
                "longitude": 73.8567,
                "altitude_m": 560.0,
                "speed_mps": 11.2,
                "heading_deg": 90.0,
                "gps_sync_status": "EXACT_MATCH",
                "gps_confidence_radius_m": 5.0,
            })

            f2 = repo.create_or_update_frame(v.id, {
                "frame_id": "test_vid_1_f000002",
                "frame_number": 2,
                "elapsed_time_sec": 0.066,
                "absolute_timestamp": datetime.now(timezone.utc).isoformat(),
                "image_width": 1280,
                "image_height": 720,
                "file_path": "frames/test_vid_1/test_vid_1_f000002.jpg",
                "file_size_bytes": 46000,
                "latitude": 18.5205,
                "longitude": 73.8568,
                "altitude_m": 560.0,
                "speed_mps": 11.3,
                "heading_deg": 90.0,
                "gps_sync_status": "EXACT_MATCH",
                "gps_confidence_radius_m": 5.0,
            })

            # 3. Detections
            repo.insert_detection(v.id, f1.id, {
                "frame_number": 1,
                "timestamp_sec": 0.033,
                "bbox": [100.0, 150.0, 200.0, 250.0],
                "confidence": 0.88,
                "class_id": 0,
                "class_name": "pothole",
            })
            repo.insert_detection(v.id, f2.id, {
                "frame_number": 2,
                "timestamp_sec": 0.066,
                "bbox": [105.0, 155.0, 205.0, 255.0],
                "confidence": 0.94,
                "class_id": 0,
                "class_name": "pothole",
            })

            # 4. Track
            t1 = repo.create_or_update_track(v.id, {
                "track_id": 1,
                "global_track_id": "test_vid_1_track_1",
                "first_frame_number": 1,
                "last_frame_number": 2,
                "detection_count": 2,
                "duration_sec": 0.033,
                "avg_confidence": 0.91,
                "max_confidence": 0.94,
            })

            # 5. Observation
            obs1 = repo.create_or_update_observation(v.id, t1.id, {
                "observation_id": "obs_test_vid_1_track_1",
                "global_track_id": "test_vid_1_track_1",
                "first_frame_id": "test_vid_1_f000001",
                "last_frame_id": "test_vid_1_f000002",
                "best_frame_id": "test_vid_1_f000002",
                "detection_count": 2,
                "first_timestamp_sec": 0.033,
                "last_timestamp_sec": 0.066,
                "duration_sec": 0.033,
                "avg_confidence": 0.91,
                "max_confidence": 0.94,
                "best_bbox": [105.0, 155.0, 205.0, 255.0],
                "bbox_history": [
                    {"frame": 1, "bbox": [100.0, 150.0, 200.0, 250.0], "confidence": 0.88},
                    {"frame": 2, "bbox": [105.0, 155.0, 205.0, 255.0], "confidence": 0.94},
                ],
                "gps_sync_statuses": ["EXACT_MATCH"],
                "representative_latitude": 18.52045,
                "representative_longitude": 73.85675,
                "representative_altitude_m": 560.0,
                "provisional_confidence_radius_m": 5.0,
            })

            # 6. Candidate Duplicate Group
            grp1 = repo.create_or_update_duplicate_group({
                "group_id": "cand_group_001",
                "member_count": 1,
                "is_cross_video": False,
                "centroid_latitude": 18.52045,
                "centroid_longitude": 73.85675,
                "max_pairwise_distance_m": 0.0,
                "match_confidence": "HIGH",
                "match_reason": "Single observation cluster",
            })
            repo.add_observation_to_group(grp1.id, obs1.id)

            session.commit()

    # --- Frame APIs Tests ---
    def test_list_frames_for_video(self):
        resp = self.client.get("/api/v1/videos/test_vid_1/frames")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total"], 2)
        self.assertEqual(len(data["items"]), 2)
        f1 = data["items"][0]
        self.assertEqual(f1["frame_id"], "test_vid_1_f000001")
        self.assertIsNotNone(f1["gps"])
        self.assertEqual(f1["gps"]["gps_sync_status"], "EXACT_MATCH")
        self.assertAlmostEqual(f1["gps"]["latitude"], 18.5204)

    def test_get_frame_detail(self):
        resp = self.client.get("/api/v1/frames/test_vid_1_f000001")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["frame_id"], "test_vid_1_f000001")
        self.assertEqual(data["detections_count"], 1)

    def test_get_nonexistent_frame_404(self):
        resp = self.client.get("/api/v1/frames/invalid_frame_id")
        self.assertEqual(resp.status_code, 404)
        self.assertEqual(resp.json()["error"], "FRAME_NOT_FOUND")

    # --- Detection APIs Tests ---
    def test_list_detections_and_filter(self):
        # All detections
        resp = self.client.get("/api/v1/videos/test_vid_1/detections")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total"], 2)

        # Filter min_confidence=0.90 -> should return only 1 (0.94)
        resp_filtered = self.client.get("/api/v1/videos/test_vid_1/detections?min_confidence=0.90")
        self.assertEqual(resp_filtered.status_code, 200)
        filtered_data = resp_filtered.json()
        self.assertEqual(filtered_data["total"], 1)
        self.assertEqual(filtered_data["items"][0]["confidence"], 0.94)

    def test_get_detection_detail(self):
        resp = self.client.get("/api/v1/detections/1")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["id"], 1)
        self.assertEqual(data["class_name"], "pothole")
        self.assertEqual(data["bbox"]["x1"], 100.0)

    # --- Track APIs Tests ---
    def test_list_and_get_tracks(self):
        resp = self.client.get("/api/v1/videos/test_vid_1/tracks")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total"], 1)
        self.assertEqual(data["items"][0]["global_track_id"], "test_vid_1_track_1")

        # Get track by global ID
        get_resp = self.client.get("/api/v1/tracks/test_vid_1_track_1")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(get_resp.json()["global_track_id"], "test_vid_1_track_1")

    # --- Observation APIs Tests ---
    def test_list_and_get_observations_with_governance(self):
        resp = self.client.get("/api/v1/observations")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total"], 1)
        obs = data["items"][0]

        # Verify Location Governance Fields
        self.assertIn("vehicle_observation", obs)
        self.assertAlmostEqual(obs["vehicle_observation"]["latitude"], 18.52045)
        self.assertAlmostEqual(obs["vehicle_observation"]["longitude"], 73.85675)
        self.assertEqual(obs["vehicle_observation"]["provisional_confidence_radius_m"], 5.0)

        # Verify Safety Disclaimer
        self.assertIn("safety_disclaimer", obs)
        self.assertIn("Vehicle position != exact road defect position", obs["safety_disclaimer"])

        # Detail View
        detail_resp = self.client.get(f"/api/v1/observations/{obs['observation_id']}")
        self.assertEqual(detail_resp.status_code, 200)
        detail_data = detail_resp.json()
        self.assertEqual(detail_data["best_frame_id"], "test_vid_1_f000002")
        self.assertIn("cand_group_001", detail_data["candidate_group_ids"])
        self.assertEqual(len(detail_data["bbox_history"]), 2)

    # --- Candidate Duplicate Groups APIs Tests ---
    def test_list_and_get_duplicate_groups(self):
        resp = self.client.get("/api/v1/duplicate-groups")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total"], 1)
        grp = data["items"][0]
        self.assertEqual(grp["group_id"], "cand_group_001")
        self.assertEqual(grp["member_count"], 1)
        self.assertIn("Candidate duplicate group based on vehicle observation proximity", grp["safety_disclaimer"])

        # Detail View with member observations
        detail_resp = self.client.get("/api/v1/duplicate-groups/cand_group_001")
        self.assertEqual(detail_resp.status_code, 200)
        detail_data = detail_resp.json()
        self.assertEqual(len(detail_data["members"]), 1)
        self.assertEqual(detail_data["members"][0]["observation_id"], "obs_test_vid_1_track_1")


if __name__ == "__main__":
    unittest.main()
