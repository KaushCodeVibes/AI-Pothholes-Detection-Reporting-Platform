"""
Unit & Integration Tests for Government Complaints & 24-Hour Escalation Engine
AI Pothole Detection & Government Escalation Platform — Phase 7
"""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import shutil
import tempfile
import unittest

from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.api.main import create_app
from src.api.dependencies import get_db, get_storage_service
from src.database.config import set_override_session_factory
from src.database.models import (
    Base,
    ComplaintStatus,
    ComplaintSeverity,
    Video,
    Track,
    Observation,
)
from src.database.repository import PotholeRepository
from src.notifications.mock_provider import MockNotificationProvider
from src.notifications.service import NotificationService
from src.storage.factory import set_override_storage
from src.storage.local import LocalFilesystemStorage
from src.workers.escalation_worker import run_escalation_check


class TestComplaintsAndEscalations(unittest.TestCase):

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

        # Create baseline entities in DB: video, track, observation
        with self.Session() as session:
            repo = PotholeRepository(session)
            v = repo.create_or_update_video({
                "video_id": "vid_complaint_test",
                "file_name": "dashcam.mp4",
                "file_path": "videos/vid_complaint_test/dashcam.mp4",
                "file_size_bytes": 1024,
                "width": 1920,
                "height": 1080,
                "fps": 30.0,
                "total_frames": 300,
                "duration_sec": 10.0,
                "fourcc": "mp4v",
            })
            t = repo.create_or_update_track(v.id, {
                "track_id": 1,
                "global_track_id": "vid_complaint_test_track_1",
                "first_frame_number": 10,
                "last_frame_number": 25,
                "detection_count": 15,
                "duration_sec": 0.50,
                "avg_confidence": 0.90,
                "max_confidence": 0.92,
            })
            obs = repo.create_or_update_observation(
                video_db_id=v.id,
                track_db_id=t.id,
                obs_dict={
                    "observation_id": "obs_test_pothole_01",
                    "global_track_id": "vid_complaint_test_track_1",
                    "first_frame_id": "f_010",
                    "last_frame_id": "f_025",
                    "best_frame_id": "f_020",
                    "detection_count": 15,
                    "first_timestamp_sec": 0.33,
                    "last_timestamp_sec": 0.83,
                    "duration_sec": 0.50,
                    "avg_confidence": 0.90,
                    "max_confidence": 0.92,
                    "best_bbox": [100.0, 200.0, 300.0, 400.0],
                    "bbox_history": [],
                    "gps_sync_statuses": ["INTERPOLATED_GPS"],
                    "representative_latitude": 18.520430,
                    "representative_longitude": 73.856744,
                    "representative_altitude_m": 560.0,
                    "provisional_confidence_radius_m": 5.0,
                },
            )
            session.commit()

    def tearDown(self):
        set_override_session_factory(None)
        set_override_storage(None)
        self.engine.dispose()
        shutil.rmtree(self.temp_storage_dir, ignore_errors=True)

    def test_complaint_creation_and_location_governance(self):
        """
        Grievance draft creation must be linked to observation and maintain location governance.
        Vehicle coordinates are explicitly marked provisional with safety disclaimer.
        """
        payload = {
            "title": "Severe road cavity on FC Road",
            "description": "Deep pothole causing vehicular deflection near Shivaji Nagar junction.",
            "severity": "HIGH",
            "evidence_urls": ["http://storage.local/evidence1.jpg"],
        }
        resp = self.client.post("/api/v1/observations/obs_test_pothole_01/complaints", json=payload)
        self.assertEqual(resp.status_code, 201)
        data = resp.json()

        self.assertEqual(data["observation_id"], "obs_test_pothole_01")
        self.assertEqual(data["status"], ComplaintStatus.DRAFT.value)
        self.assertEqual(data["approval_status"], "PENDING")
        self.assertEqual(data["severity"], "HIGH")
        self.assertEqual(data["title"], payload["title"])
        self.assertAlmostEqual(data["vehicle_observation_latitude"], 18.520430, places=5)
        self.assertAlmostEqual(data["vehicle_observation_longitude"], 73.856744, places=5)
        self.assertIn("Vehicle position != exact road defect position", data["safety_disclaimer"])
        self.assertEqual(len(data["evidence_urls"]), 1)

        complaint_id = data["complaint_id"]

        # Check detail endpoint
        get_res = self.client.get(f"/api/v1/complaints/{complaint_id}")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["complaint_id"], complaint_id)

        # Check audit trail has CREATED action
        hist_res = self.client.get(f"/api/v1/complaints/{complaint_id}/history")
        self.assertEqual(hist_res.status_code, 200)
        history = hist_res.json()
        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["action"], "CREATED")
        self.assertEqual(history[0]["to_status"], ComplaintStatus.DRAFT.value)

    def test_complaint_approval_workflow(self):
        """
        Administrative review transitions DRAFT -> APPROVED.
        Assigns official jurisdiction and recipient officer.
        """
        # Create draft
        draft_resp = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "Pothole for approval",
                "description": "Standard observation awaiting approval.",
                "severity": "MEDIUM",
            },
        )
        c_id = draft_resp.json()["complaint_id"]

        # Approve
        approve_payload = {
            "approved_by": "Administrator Sharma",
            "assigned_officer_id": "OFF_PUNE_01",
            "assigned_officer_name": "Junior Road Engineer",
            "assigned_officer_email": "junior.engineer@pune.gov.in",
            "jurisdiction": "PUNE_MUNICIPAL_CORP",
        }
        app_res = self.client.post(f"/api/v1/complaints/{c_id}/approve", json=approve_payload)
        self.assertEqual(app_res.status_code, 200)
        data = app_res.json()
        self.assertEqual(data["status"], ComplaintStatus.APPROVED.value)
        self.assertEqual(data["approval_status"], "APPROVED")
        self.assertEqual(data["approved_by"], "Administrator Sharma")
        self.assertEqual(data["assigned_officer_name"], "Junior Road Engineer")
        self.assertEqual(data["jurisdiction"], "PUNE_MUNICIPAL_CORP")

        # Verify audit history
        hist = self.client.get(f"/api/v1/complaints/{c_id}/history").json()
        self.assertEqual(len(hist), 2)
        self.assertEqual(hist[1]["action"], "APPROVED")
        self.assertEqual(hist[1]["from_status"], ComplaintStatus.DRAFT.value)
        self.assertEqual(hist[1]["to_status"], ComplaintStatus.APPROVED.value)

    def test_complaint_rejection_workflow(self):
        """
        Administrative review can reject complaints with explicit documented reason.
        """
        draft_resp = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "Spurious detection",
                "description": "Object appears to be surface shadow or non-hazard.",
                "severity": "LOW",
            },
        )
        c_id = draft_resp.json()["complaint_id"]

        rej_res = self.client.post(
            f"/api/v1/complaints/{c_id}/reject",
            json={"rejected_by": "Supervisor Patil", "reason": "Manhole cover, not a pothole."},
        )
        self.assertEqual(rej_res.status_code, 200)
        data = rej_res.json()
        self.assertEqual(data["status"], ComplaintStatus.REJECTED.value)
        self.assertEqual(data["approval_status"], "REJECTED")

        # Attempting to approve a rejected complaint must fail with 409 Conflict
        app_res = self.client.post(
            f"/api/v1/complaints/{c_id}/approve",
            json={"approved_by": "Supervisor Patil"},
        )
        self.assertEqual(app_res.status_code, 409)

    def test_cannot_submit_unapproved_draft(self):
        """
        Strict human approval policy: Unapproved DRAFT complaints cannot be submitted to authorities.
        """
        draft_resp = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "Unapproved draft",
                "description": "Draft not yet evaluated by supervisor.",
                "severity": "CRITICAL",
            },
        )
        c_id = draft_resp.json()["complaint_id"]

        sub_res = self.client.post(f"/api/v1/complaints/{c_id}/submit")
        self.assertEqual(sub_res.status_code, 409)
        self.assertIn("must be in APPROVED status before submission", sub_res.json()["message"])

    def test_official_submission_and_24h_sla_timer(self):
        """
        Official submission transitions complaint to SUBMITTED and starts the 24-hour escalation clock.
        """
        # Create and approve
        c_id = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "Approved pothole for submission",
                "description": "Reviewed and confirmed road hazard.",
                "severity": "HIGH",
            },
        ).json()["complaint_id"]

        self.client.post(
            f"/api/v1/complaints/{c_id}/approve",
            json={
                "approved_by": "Reviewer A",
                "assigned_officer_id": "OFF_PUNE_01",
                "assigned_officer_name": "Junior Road Engineer",
                "assigned_officer_email": "junior.engineer@pune.gov.in",
                "jurisdiction": "PUNE_MUNICIPAL_CORP",
            },
        )

        # Submit
        before_submit = datetime.now(timezone.utc)
        sub_res = self.client.post(f"/api/v1/complaints/{c_id}/submit")
        self.assertEqual(sub_res.status_code, 200)
        data = sub_res.json()

        self.assertEqual(data["status"], ComplaintStatus.SUBMITTED.value)
        self.assertIsNotNone(data["submitted_at"])
        self.assertIsNotNone(data["escalation_deadline_utc"])

        # Verify SLA deadline is 24 hours (86400s) from submitted_at
        submitted_at = datetime.fromisoformat(data["submitted_at"])
        deadline = datetime.fromisoformat(data["escalation_deadline_utc"])
        diff_hours = (deadline - submitted_at).total_seconds() / 3600.0
        self.assertAlmostEqual(diff_hours, 24.0, places=2)

        # Verify initial notification was logged in DB
        with self.Session() as session:
            repo = PotholeRepository(session)
            complaint = repo.get_complaint_by_id(c_id)
            notifs = complaint.notifications
            self.assertEqual(len(notifs), 1)
            self.assertEqual(notifs[0].notification_type, "INITIAL_SUBMISSION")
            self.assertEqual(notifs[0].recipient_email, "junior.engineer@pune.gov.in")
            self.assertIn(notifs[0].status, ("DELIVERED", "SIMULATED", "SENT"))

        # Re-submitting an already SUBMITTED complaint must fail with 409 Conflict
        resub_res = self.client.post(f"/api/v1/complaints/{c_id}/submit")
        self.assertEqual(resub_res.status_code, 409)

    def test_explicit_acknowledgement_stops_escalation(self):
        """
        Explicit officer acknowledgement stops the 24-hour escalation SLA.
        """
        # Create, approve, submit
        c_id = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "To be acknowledged",
                "description": "Awaiting initial acknowledgement.",
                "severity": "MEDIUM",
            },
        ).json()["complaint_id"]
        self.client.post(
            f"/api/v1/complaints/{c_id}/approve",
            json={"approved_by": "Reviewer A", "assigned_officer_email": "junior.engineer@pune.gov.in"},
        )
        self.client.post(f"/api/v1/complaints/{c_id}/submit")

        # Acknowledge
        ack_res = self.client.post(
            f"/api/v1/complaints/{c_id}/acknowledge",
            json={"acknowledged_by": "Junior Engineer Ramesh", "source": "PORTAL_ACTION"},
        )
        self.assertEqual(ack_res.status_code, 200)
        data = ack_res.json()
        self.assertEqual(data["status"], ComplaintStatus.ACKNOWLEDGED.value)
        self.assertEqual(data["acknowledged_by"], "Junior Engineer Ramesh")
        self.assertIsNotNone(data["acknowledged_at"])

        # Manually backdate deadline to past
        with self.Session() as session:
            repo = PotholeRepository(session)
            comp = repo.get_complaint_by_id(c_id)
            comp.escalation_deadline_utc = datetime.now(timezone.utc) - timedelta(hours=2)
            session.commit()

        # Run escalation check
        check_res = self.client.post("/api/v1/escalations/check")
        self.assertEqual(check_res.status_code, 200)
        result = check_res.json()
        # Acknowledged complaint must NOT be escalated
        self.assertEqual(result["officer_escalated"], 0)
        self.assertEqual(result["manual_review_flagged"], 0)

        # Status remains ACKNOWLEDGED
        refreshed = self.client.get(f"/api/v1/complaints/{c_id}").json()
        self.assertEqual(refreshed["status"], ComplaintStatus.ACKNOWLEDGED.value)

    def test_24h_escalation_with_verified_hierarchy(self):
        """
        When 24h SLA is breached and verified senior officer exists,
        complaint escalates to senior officer and status transitions to ESCALATED.
        """
        # Create, approve with PUNE_MUNICIPAL_CORP level 1, submit
        c_id = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "Breached complaint with hierarchy",
                "description": "Urgent pothole remediation required.",
                "severity": "CRITICAL",
            },
        ).json()["complaint_id"]
        self.client.post(
            f"/api/v1/complaints/{c_id}/approve",
            json={
                "approved_by": "Reviewer A",
                "assigned_officer_id": "OFF_PUNE_01",
                "assigned_officer_name": "Junior Road Engineer",
                "assigned_officer_email": "junior.engineer@pune.gov.in",
                "jurisdiction": "PUNE_MUNICIPAL_CORP",
            },
        )
        self.client.post(f"/api/v1/complaints/{c_id}/submit")

        # Set deadline to 2 hours in the past
        with self.Session() as session:
            repo = PotholeRepository(session)
            comp = repo.get_complaint_by_id(c_id)
            comp.escalation_deadline_utc = datetime.now(timezone.utc) - timedelta(hours=2)
            session.commit()

        # Trigger escalation check
        check_res = self.client.post("/api/v1/escalations/check")
        self.assertEqual(check_res.status_code, 200)
        res_data = check_res.json()
        self.assertEqual(res_data["overdue_scanned"], 1)
        self.assertEqual(res_data["officer_escalated"], 1)
        self.assertEqual(res_data["manual_review_flagged"], 0)

        # Check updated complaint status
        comp_detail = self.client.get(f"/api/v1/complaints/{c_id}").json()
        self.assertEqual(comp_detail["status"], ComplaintStatus.ESCALATED.value)
        self.assertEqual(comp_detail["current_escalation_level"], 2)
        self.assertFalse(comp_detail["requires_manual_escalation"])

        # Check escalation event record
        events_res = self.client.get("/api/v1/escalations")
        self.assertEqual(events_res.status_code, 200)
        events = events_res.json()["items"]
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["complaint_id"], c_id)
        self.assertEqual(events[0]["escalation_level"], 2)
        self.assertEqual(events[0]["previous_officer_id"], "OFF_PUNE_01")
        self.assertEqual(events[0]["escalated_to_officer_id"], "OFF_PUNE_02")
        self.assertEqual(events[0]["escalation_status"], "DISPATCHED")

    def test_24h_escalation_unverified_hierarchy_manual_flag(self):
        """
        STRICT GOVERNANCE RULE: If hierarchy is unverified, do NOT invent fake officers.
        Flag complaint as ESCALATION_PENDING with requires_manual_escalation=True.
        """
        # Create, approve with UNVERIFIED jurisdiction, submit
        c_id = self.client.post(
            "/api/v1/observations/obs_test_pothole_01/complaints",
            json={
                "title": "Breached complaint without hierarchy",
                "description": "Pothole in unverified area.",
                "severity": "HIGH",
            },
        ).json()["complaint_id"]
        self.client.post(
            f"/api/v1/complaints/{c_id}/approve",
            json={
                "approved_by": "Reviewer A",
                "assigned_officer_id": "OFF_UNKNOWN_99",
                "assigned_officer_name": "Field Worker",
                "assigned_officer_email": "worker@unknown.gov.in",
                "jurisdiction": "UNVERIFIED_RURAL_PANCHAYAT",
            },
        )
        self.client.post(f"/api/v1/complaints/{c_id}/submit")

        # Set deadline to 1 hour in the past
        with self.Session() as session:
            repo = PotholeRepository(session)
            comp = repo.get_complaint_by_id(c_id)
            comp.escalation_deadline_utc = datetime.now(timezone.utc) - timedelta(hours=1)
            session.commit()

        # Trigger escalation check
        check_res = self.client.post("/api/v1/escalations/check")
        self.assertEqual(check_res.status_code, 200)
        res_data = check_res.json()
        self.assertEqual(res_data["overdue_scanned"], 1)
        self.assertEqual(res_data["officer_escalated"], 0)
        self.assertEqual(res_data["manual_review_flagged"], 1)

        # Check complaint status
        comp_detail = self.client.get(f"/api/v1/complaints/{c_id}").json()
        self.assertEqual(comp_detail["status"], ComplaintStatus.ESCALATION_PENDING.value)
        self.assertTrue(comp_detail["requires_manual_escalation"])

        # Check escalation event shows manual intervention required
        events_res = self.client.get("/api/v1/escalations")
        events = events_res.json()["items"]
        self.assertEqual(len(events), 1)
        self.assertIsNone(events[0]["escalated_to_officer_id"])
        self.assertEqual(events[0]["escalation_status"], "MANUAL_INTERVENTION_REQUIRED")
        self.assertIn("No verified senior officer", events[0]["notes"])


if __name__ == "__main__":
    unittest.main()
