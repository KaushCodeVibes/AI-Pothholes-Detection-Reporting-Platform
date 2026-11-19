"""
Unit Tests for Health & Readiness APIs
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import unittest
from unittest.mock import MagicMock
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.api.main import create_app
from src.api.dependencies import get_db, get_storage_service
from src.database.models import Base
from src.storage.local import LocalFilesystemStorage
import tempfile
import shutil


class TestHealthAPIs(unittest.TestCase):

    def setUp(self):
        self.engine = sa.create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=sa.pool.StaticPool,
            echo=False,
        )
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)

        self.temp_dir = tempfile.mkdtemp()
        self.storage = LocalFilesystemStorage(root_dir=self.temp_dir)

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
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_health_live_endpoint(self):
        response = self.client.get("/health/live")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "alive")
        self.assertIn("timestamp", data)

    def test_health_ready_healthy(self):
        response = self.client.get("/health/ready")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "ready")
        self.assertTrue(data["database"]["connected"])
        self.assertEqual(data["database"]["dialect"], "sqlite")
        self.assertFalse(data["database"]["postgis_available"])
        self.assertTrue(data["storage"]["accessible"])

    def test_health_ready_db_failure(self):
        # Override with broken database session
        def broken_get_db():
            mock_session = MagicMock()
            mock_session.execute.side_effect = Exception("DB connection timeout")
            yield mock_session

        self.app.dependency_overrides[get_db] = broken_get_db
        response = self.client.get("/health/ready")
        self.assertEqual(response.status_code, 503)
        data = response.json()
        self.assertEqual(data["status"], "degraded")
        self.assertFalse(data["database"]["connected"])
        self.assertEqual(data["database"]["dialect"], "unreachable")


if __name__ == "__main__":
    unittest.main()
