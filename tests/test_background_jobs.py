"""
Unit & Integration Tests for Video Processing Jobs & Worker
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from pathlib import Path
import shutil
import tempfile
import unittest
import cv2
import numpy as np
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.api.main import create_app
from src.api.dependencies import get_db, get_storage_service
from src.database.config import set_override_session_factory
from src.database.models import Base, JobStatus, ProcessingStage
from src.database.repository import PotholeRepository
from src.storage.factory import set_override_storage
from src.storage.local import LocalFilesystemStorage
from src.workers.config import worker_settings
from src.workers.pipeline_runner import run_video_processing_pipeline


def create_dummy_mp4(file_path: Path, width=64, height=64, fps=10.0, num_frames=10):
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(str(file_path), fourcc, fps, (width, height))
    for i in range(num_frames):
        frame = np.zeros((height, width, 3), dtype=np.uint8)
        frame[:] = (i * 20, i * 15, i * 10)
        out.write(frame)
    out.release()


class TestBackgroundJobs(unittest.TestCase):

    def setUp(self):
        self.engine = sa.create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=sa.pool.StaticPool,
            echo=False,
        )
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        set_override_session_factory(self.Session)

        self.temp_storage_dir = tempfile.mkdtemp()
        self.storage = LocalFilesystemStorage(root_dir=self.temp_storage_dir)
        set_override_storage(self.storage)

        self.temp_work_dir = tempfile.mkdtemp()
        self.dummy_video_path = Path(self.temp_work_dir) / "dashcam_job_test.mp4"
        create_dummy_mp4(self.dummy_video_path)

        # Ensure processed data writes to temp dir
        self.old_proc_dir = worker_settings.PROCESSED_DATA_DIR
        self.temp_proc_dir = Path(self.temp_work_dir) / "processed"
        worker_settings.PROCESSED_DATA_DIR = self.temp_proc_dir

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

        # Upload initial test video
        with open(self.dummy_video_path, "rb") as f:
            files = {"file": ("dashcam_job_test.mp4", f, "video/mp4")}
            data = {"video_id": "vid_job_test"}
            r = self.client.post("/api/v1/videos", files=files, data=data)
            self.assertEqual(r.status_code, 201)

    def tearDown(self):
        set_override_session_factory(None)
        set_override_storage(None)
        self.engine.dispose()
        shutil.rmtree(self.temp_storage_dir, ignore_errors=True)
        shutil.rmtree(self.temp_work_dir, ignore_errors=True)
        worker_settings.PROCESSED_DATA_DIR = self.old_proc_dir

    def test_job_waiting_for_model_when_weights_absent(self):
        """
        When use_mock=False and custom Phase 2 YOLO weights do not exist,
        the job must enter WAITING_FOR_MODEL state rather than crashing or faking detections.
        """
        # Ensure fake non-existent path
        worker_settings.YOLO_WEIGHTS_PATH = Path(self.temp_work_dir) / "nonexistent_best.pt"

        resp = self.client.post(
            "/api/v1/videos/vid_job_test/process",
            json={"use_mock": False, "sampling_interval_sec": 1.0},
        )
        self.assertEqual(resp.status_code, 202)
        data = resp.json()
        self.assertEqual(data["job_status"], JobStatus.WAITING_FOR_MODEL.value)
        self.assertEqual(data["processing_stage"], ProcessingStage.YOLO_INFERENCE.value)
        self.assertIn("Custom YOLO26s weights (best.pt) are pending", data["safe_error_message"])

    def test_job_successful_mock_execution(self):
        """
        When use_mock=True, the worker must run full pipeline:
        Frame extraction -> Mock detection -> ByteTrack -> Observations -> Deduplication -> DB persistence.
        """
        resp = self.client.post(
            "/api/v1/videos/vid_job_test/process",
            json={"use_mock": True, "sampling_interval_sec": 0.5},
        )
        self.assertEqual(resp.status_code, 202)
        data = resp.json()
        self.assertEqual(data["job_status"], JobStatus.COMPLETED.value)
        self.assertEqual(data["processing_stage"], ProcessingStage.DONE.value)
        self.assertEqual(data["progress_percentage"], 100.0)
        self.assertGreater(data["duration_sec"], 0.0)

        # Verify DB records were populated
        with self.Session() as session:
            repo = PotholeRepository(session)
            frames, f_count = repo.list_frames_by_video("vid_job_test")
            self.assertGreater(f_count, 0)
            tracks, t_count = repo.list_tracks_by_video("vid_job_test")
            self.assertGreater(t_count, 0)
            obs, o_count = repo.list_observations(video_id_str="vid_job_test")
            self.assertGreater(o_count, 0)

    def test_prevent_duplicate_concurrent_jobs(self):
        """
        A second processing request on an already active video must be rejected with 409 Conflict.
        """
        # Manually create an active job in QUEUED status
        with self.Session() as session:
            repo = PotholeRepository(session)
            v = repo.get_video_by_id("vid_job_test")
            repo.create_job(v.id, idempotency_key="active_test_key", job_id_str="job_active_1")
            session.commit()

        # Attempt to queue another job
        resp = self.client.post(
            "/api/v1/videos/vid_job_test/process",
            json={"use_mock": True},
        )
        self.assertEqual(resp.status_code, 409)
        self.assertIn("already QUEUED", resp.json()["message"])

    def test_list_and_get_jobs(self):
        # Create completed mock job
        self.client.post(
            "/api/v1/videos/vid_job_test/process",
            json={"use_mock": True},
        )

        resp = self.client.get("/api/v1/jobs")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertGreaterEqual(data["total"], 1)

        job_id = data["items"][0]["job_id"]
        get_res = self.client.get(f"/api/v1/jobs/{job_id}")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["job_id"], job_id)


if __name__ == "__main__":
    unittest.main()
