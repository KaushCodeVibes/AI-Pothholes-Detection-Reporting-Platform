"""
Operators & Database Management API Test Suite
AI Pothole Detection & Government Escalation Platform — Phase 8
"""
import unittest
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.api.main import create_app
from src.api.dependencies import get_db
from src.database.models import Base, Operator, MonitoringLocation
from src.database.config import set_override_session_factory, init_database


class TestOperatorsAPI(unittest.TestCase):
    def setUp(self):
        self.engine = sa.create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=sa.pool.StaticPool,
            echo=False,
        )
        Base.metadata.create_all(bind=self.engine)
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False, autocommit=False)
        set_override_session_factory(self.SessionLocal)

        # Seed initial database state including designated Senior Operator
        init_database(self.engine)

        self.app = create_app()

        def override_get_db():
            session = self.SessionLocal()
            try:
                yield session
                session.commit()
            except Exception:
                session.rollback()
                raise
            finally:
                session.close()

        self.app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(self.app)

    def tearDown(self):
        set_override_session_factory(None)
        Base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def test_senior_operator_pre_registered(self):
        """Verifies Kaustubh S Sandeep is automatically registered as Senior Operator."""
        res = self.client.get("/api/v1/operators/senior")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["name"], "Kaustubh S Sandeep")
        self.assertEqual(data["email"], "kaustubh.suprabandh_btech24@gsv.ac.in")
        self.assertEqual(data["is_senior"], True)
        self.assertEqual(data["role"], "SENIOR_OPERATOR")

    def test_create_and_get_operator(self):
        """Verifies manual registration and retrieval of a field operator."""
        payload = {
            "operator_id": "OP_TEST_01",
            "name": "Er. Anita Deshmukh",
            "email": "anita.deshmukh@pmc.gov.in",
            "phone": "+91 98220 33445",
            "designation": "Assistant Engineer (Roads)",
            "role": "OPERATOR",
            "is_active": True,
            "department": "Road Maintenance",
            "jurisdiction": "PUNE_MUNICIPAL_CORP",
            "assigned_locations": ["LOC_PUNE_01"],
        }
        res = self.client.post("/api/v1/operators", json=payload)
        self.assertEqual(res.status_code, 201)
        created = res.json()
        self.assertEqual(created["operator_id"], "OP_TEST_01")
        self.assertEqual(created["name"], "Er. Anita Deshmukh")
        self.assertIn("LOC_PUNE_01", created["assigned_locations"])

        # Fetch by ID
        get_res = self.client.get("/api/v1/operators/OP_TEST_01")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["phone"], "+91 98220 33445")

    def test_duplicate_email_conflict(self):
        """Verifies registering an operator with an existing email returns 409 Conflict."""
        payload = {
            "operator_id": "OP_DUP_01",
            "name": "Duplicate Operator",
            "email": "kaustubh.suprabandh_btech24@gsv.ac.in",  # already senior op
            "designation": "Inspector",
        }
        res = self.client.post("/api/v1/operators", json=payload)
        self.assertEqual(res.status_code, 409)

    def test_update_operator(self):
        """Verifies updating operator fields."""
        payload = {
            "operator_id": "OP_UPDATE_TEST",
            "name": "Original Name",
            "email": "original@pmc.gov.in",
            "designation": "Officer",
        }
        self.client.post("/api/v1/operators", json=payload)

        update_payload = {
            "name": "Updated Name",
            "phone": "+91 99999 88888",
            "designation": "Senior Field Officer",
        }
        res = self.client.put("/api/v1/operators/OP_UPDATE_TEST", json=update_payload)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["name"], "Updated Name")
        self.assertEqual(res.json()["phone"], "+91 99999 88888")

    def test_safe_delete_operator(self):
        """Verifies safe deletion and prevention of deleting Senior Operator."""
        # Cannot delete Senior Operator
        del_senior = self.client.delete("/api/v1/operators/OP_SENIOR_GSV_01")
        self.assertEqual(del_senior.status_code, 400)

        # Create temporary operator
        payload = {
            "operator_id": "OP_TEMP",
            "name": "Temporary Operator",
            "email": "temp@pmc.gov.in",
            "designation": "Trainee",
        }
        self.client.post("/api/v1/operators", json=payload)

        # Successfully delete
        del_res = self.client.delete("/api/v1/operators/OP_TEMP")
        self.assertEqual(del_res.status_code, 204)

        # Verify 404 after deletion
        get_res = self.client.get("/api/v1/operators/OP_TEMP")
        self.assertEqual(get_res.status_code, 404)

    def test_database_overview_endpoint(self):
        """Verifies /api/v1/database/overview returns accurate entity counts."""
        res = self.client.get("/api/v1/database/overview")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("total_locations", data)
        self.assertIn("total_operators", data)
        self.assertIn("total_senior_operators", data)
        self.assertGreaterEqual(data["total_senior_operators"], 1)


if __name__ == "__main__":
    unittest.main()
