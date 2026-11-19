"""
Unit & Integration Tests for Video Upload & Lifecycle APIs
AI Pothole Detection & Government Escalation Platform — Phase 6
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
from src.api.config import settings
from src.api.dependencies import get_db, get_storage_service
from src.database.models import Base
from src.storage.local import LocalFilesystemStorage


def create_test_mp4(file_path: Path, width=64, height=64, fps=10.0, num_frames=5):
    """Generate a tiny valid MP4 video using OpenCV."""
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(str(file_path), fourcc, fps, (width, height))
    for i in range(num_frames):
        frame = np.zeros((height, width, 3), dtype=np.uint8)
        # Add some pixel intensity
        frame[:] = (i * 30, i * 20, i * 10)
        out.write(frame)
    out.release()


class TestVideoAPIs(unittest.TestCase):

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

        self.temp_work_dir = tempfile.mkdtemp()
        self.dummy_video_path = Path(self.temp_work_dir) / "test_dashcam.mp4"
        create_test_mp4(self.dummy_video_path)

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
        shutil.rmtree(self.temp_work_dir, ignore_errors=True)

    def test_upload_video_success(self):
        with open(self.dummy_video_path, "rb") as f:
            files = {"file": ("test_dashcam.mp4", f, "video/mp4")}
            data = {"video_id": "vid_test_custom_1"}
            response = self.client.post("/api/v1/videos", files=files, data=data)

        self.assertEqual(response.status_code, 201)
        res_json = response.json()
        self.assertEqual(res_json["video_id"], "vid_test_custom_1")
        self.assertEqual(res_json["file_name"], "test_dashcam.mp4")
        self.assertEqual(res_json["resolution"], "64x64")
        self.assertGreater(res_json["file_size_bytes"], 0)

        # Verify storage existence
        self.assertTrue(self.storage.exists(res_json["storage_key"]))

        # Retrieve video via GET /api/v1/videos/{video_id}
        get_res = self.client.get("/api/v1/videos/vid_test_custom_1")
        self.assertEqual(get_res.status_code, 200)
        detail = get_res.json()
        self.assertEqual(detail["video_id"], "vid_test_custom_1")
        self.assertEqual(detail["width"], 64)
        self.assertEqual(detail["height"], 64)

    def test_upload_rejects_invalid_extension(self):
        bad_file = Path(self.temp_work_dir) / "malicious.exe"
        bad_file.write_bytes(b"MZ\x90\x00not a video")

        with open(bad_file, "rb") as f:
            files = {"file": ("malicious.exe", f, "application/octet-stream")}
            response = self.client.post("/api/v1/videos", files=files)

        self.assertEqual(response.status_code, 400)
        res_json = response.json()
        self.assertEqual(res_json["error"], "INVALID_VIDEO_FILE")
        self.assertIn("Unsupported video file extension", res_json["message"])

    def test_upload_rejects_oversized_file(self):
        original_max = settings.MAX_UPLOAD_SIZE_BYTES
        try:
            # Set artificial limit to 10 bytes
            settings.MAX_UPLOAD_SIZE_BYTES = 10
            with open(self.dummy_video_path, "rb") as f:
                files = {"file": ("test_dashcam.mp4", f, "video/mp4")}
                response = self.client.post("/api/v1/videos", files=files)

            self.assertEqual(response.status_code, 413)
            res_json = response.json()
            self.assertEqual(res_json["error"], "PAYLOAD_TOO_LARGE")
        finally:
            settings.MAX_UPLOAD_SIZE_BYTES = original_max

    def test_upload_sanitizes_path_traversal(self):
        with open(self.dummy_video_path, "rb") as f:
            # Traversal attempts in filename
            files = {"file": ("../../etc/passwd.mp4", f, "video/mp4")}
            response = self.client.post("/api/v1/videos", files=files)

        self.assertEqual(response.status_code, 400)
        res_json = response.json()
        self.assertEqual(res_json["error"], "PATH_TRAVERSAL_DETECTED")

    def test_list_videos_and_pagination(self):
        # Upload 3 videos
        for i in range(3):
            with open(self.dummy_video_path, "rb") as f:
                files = {"file": (f"video_{i}.mp4", f, "video/mp4")}
                data = {"video_id": f"vid_multi_{i}"}
                r = self.client.post("/api/v1/videos", files=files, data=data)
                self.assertEqual(r.status_code, 201)

        # List all
        resp = self.client.get("/api/v1/videos?limit=2&offset=0")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total"], 3)
        self.assertEqual(len(data["items"]), 2)
        self.assertEqual(data["limit"], 2)
        self.assertEqual(data["offset"], 0)

        # Next page
        resp_next = self.client.get("/api/v1/videos?limit=2&offset=2")
        self.assertEqual(resp_next.status_code, 200)
        data_next = resp_next.json()
        self.assertEqual(len(data_next["items"]), 1)

    def test_delete_video_with_storage_cleanup(self):
        # 1. Upload video
        with open(self.dummy_video_path, "rb") as f:
            files = {"file": ("to_delete.mp4", f, "video/mp4")}
            data = {"video_id": "vid_to_delete"}
            r = self.client.post("/api/v1/videos", files=files, data=data)
            self.assertEqual(r.status_code, 201)
            storage_key = r.json()["storage_key"]

        self.assertTrue(self.storage.exists(storage_key))

        # 2. Delete video
        del_res = self.client.delete("/api/v1/videos/vid_to_delete")
        self.assertEqual(del_res.status_code, 204)

        # 3. Verify removed from storage and database
        self.assertFalse(self.storage.exists(storage_key))
        get_res = self.client.get("/api/v1/videos/vid_to_delete")
        self.assertEqual(get_res.status_code, 404)

    def test_get_nonexistent_video_404(self):
        resp = self.client.get("/api/v1/videos/nonexistent_id")
        self.assertEqual(resp.status_code, 404)
        self.assertEqual(resp.json()["error"], "VIDEO_NOT_FOUND")


if __name__ == "__main__":
    unittest.main()
