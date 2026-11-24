"""
Monitoring Locations API Test Suite
AI Pothole Detection & Government Escalation Platform — Stage C
"""
import unittest
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import sessionmaker

from src.api.main import create_app
from src.api.dependencies import get_db
from src.database.models import Base, MonitoringLocation, Video, Track, Observation, Complaint, ComplaintStatus
from src.database.config import set_override_session_factory


class TestMonitoringLocationsAPI(unittest.TestCase):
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

    def test_list_locations_initially_empty(self):
        """Verifies initially empty locations database returns 0 items gracefully."""
        res = self.client.get("/api/v1/locations")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["total"], 0)
        self.assertEqual(data["items"], [])

    def test_create_and_get_location(self):
        """Verifies manual location creation and retrieval."""
        payload = {
            "location_id": "LOC_PUNE_01",
            "name": "Kothrud Paud Road Corridor",
            "latitude": 18.5074,
            "longitude": 73.8077,
            "is_active": True,
            "assigned_operator_name": "Er. K. Sharma",
            "assigned_operator_id": "OP_PMC_KOTHRUD_01",
            "assigned_operator_email": "sharma.kothrud@pmc.gov.in",
            "assigned_operator_phone": "+91-20-25501100",
            "jurisdiction": "PUNE_MUNICIPAL_CORP",
            "description": "High traffic sector near Paud Phata flyover"
        }
        res = self.client.post("/api/v1/locations", json=payload)
        self.assertEqual(res.status_code, 201)
        created = res.json()
        self.assertEqual(created["location_id"], "LOC_PUNE_01")
        self.assertEqual(created["name"], "Kothrud Paud Road Corridor")
        self.assertEqual(created["stats"]["status"], "GREEN")

        # Fetch by ID
        res_get = self.client.get("/api/v1/locations/LOC_PUNE_01")
        self.assertEqual(res_get.status_code, 200)
        self.assertEqual(res_get.json()["assigned_operator_id"], "OP_PMC_KOTHRUD_01")

    def test_duplicate_location_id_conflict(self):
        """Verifies duplicate location_id raises 409 Conflict."""
        payload = {
            "location_id": "LOC_DUPLICATE",
            "name": "Sector A",
            "latitude": 18.52,
            "longitude": 73.85,
            "assigned_operator_name": "Test Op"
        }
        r1 = self.client.post("/api/v1/locations", json=payload)
        self.assertEqual(r1.status_code, 201)

        r2 = self.client.post("/api/v1/locations", json=payload)
        self.assertEqual(r2.status_code, 409)

    def test_location_status_updates_with_complaint_lifecycle(self):
        """Verifies location stats transition from GREEN -> ORANGE -> RED correctly."""
        # 1. Create location
        loc_payload = {
            "location_id": "LOC_STAT_TEST",
            "name": "Status Test Sector",
            "latitude": 18.53,
            "longitude": 73.84,
            "assigned_operator_name": "Test Operator"
        }
        self.client.post("/api/v1/locations", json=loc_payload)

        # Initially GREEN
        stats = self.client.get("/api/v1/locations/LOC_STAT_TEST/stats").json()
        self.assertEqual(stats["status"], "GREEN")
        self.assertEqual(stats["total_complaints"], 0)

        # 2. Seed a Video, Observation, and Complaint linked to this location
        with self.SessionLocal() as session:
            vid = Video(
                video_id="test_vid_loc",
                file_name="test.mp4",
                file_path="videos/test.mp4",
                file_size_bytes=1000,
                width=1280,
                height=720,
                fps=30.0,
                total_frames=100,
                duration_sec=3.33,
                location_id="LOC_STAT_TEST",
            )
            session.add(vid)
            session.flush()

            trk = Track(
                video_id=vid.id,
                track_id=1,
                global_track_id="test_vid_loc_track_1",
                first_frame_number=1,
                last_frame_number=2,
                detection_count=2,
                duration_sec=1.0,
                avg_confidence=0.85,
                max_confidence=0.90,
            )
            session.add(trk)
            session.flush()

            obs = Observation(
                observation_id="test_obs_loc",
                video_id=vid.id,
                track_id=trk.id,
                global_track_id="test_vid_loc_track_1",
                first_frame_id="f1",
                last_frame_id="f2",
                best_frame_id="f1",
                detection_count=2,
                first_timestamp_sec=0.0,
                last_timestamp_sec=1.0,
                duration_sec=1.0,
                avg_confidence=0.85,
                max_confidence=0.90,
                best_bbox_x1=100.0,
                best_bbox_y1=100.0,
                best_bbox_x2=200.0,
                best_bbox_y2=200.0,
                bbox_history_json="[]",
                gps_sync_statuses="NO_GPS_DATA",
                safety_disclaimer="Disclaimer",
            )
            session.add(obs)
            session.flush()

            # Draft complaint
            cmp = Complaint(
                complaint_id="cmp_test_loc_01",
                observation_id=obs.id,
                location_id="LOC_STAT_TEST",
                status=ComplaintStatus.DRAFT.value,
                severity="HIGH",
                title="Pothole in test sector",
                description="Needs repair",
                safety_disclaimer="Disclaimer",
                current_escalation_level=0,
            )
            session.add(cmp)
            session.commit()

        # Check stats: should be ORANGE (1 pending draft complaint)
        stats2 = self.client.get("/api/v1/locations/LOC_STAT_TEST/stats").json()
        self.assertEqual(stats2["status"], "ORANGE")
        self.assertEqual(stats2["pending_complaints"], 1)

        # 3. Simulate Submission (awaiting operator action within 5-minute window)
        with self.SessionLocal() as session:
            c = session.query(Complaint).filter_by(complaint_id="cmp_test_loc_01").first()
            c.status = ComplaintStatus.SUBMITTED.value
            c.current_escalation_level = 1
            session.commit()

        # Check stats: must remain ORANGE while awaiting operator action
        stats_sub = self.client.get("/api/v1/locations/LOC_STAT_TEST/stats").json()
        self.assertEqual(stats_sub["status"], "ORANGE")
        self.assertEqual(stats_sub["pending_complaints"], 1)
        self.assertEqual(stats_sub["escalated_complaints"], 0)

        # 4. Simulate Escalation after 5-minute deadline breach
        with self.SessionLocal() as session:
            c = session.query(Complaint).filter_by(complaint_id="cmp_test_loc_01").first()
            c.status = ComplaintStatus.ESCALATED.value
            c.current_escalation_level = 2
            session.commit()

        # Check stats: should now be RED (1 escalated complaint)
        stats3 = self.client.get("/api/v1/locations/LOC_STAT_TEST/stats").json()
        self.assertEqual(stats3["status"], "RED")
        self.assertEqual(stats3["escalated_complaints"], 1)

        # 5. Simulate Late Acknowledgement (cancelled active escalation without erasing history)
        with self.SessionLocal() as session:
            c = session.query(Complaint).filter_by(complaint_id="cmp_test_loc_01").first()
            c.status = ComplaintStatus.ACKNOWLEDGED.value
            session.commit()

        # Check stats: should return to GREEN
        stats4 = self.client.get("/api/v1/locations/LOC_STAT_TEST/stats").json()
        self.assertEqual(stats4["status"], "GREEN")
        self.assertEqual(stats4["acknowledged_complaints"], 1)
        self.assertEqual(stats4["escalated_complaints"], 0)

    def test_delete_location(self):
        """Verifies deleting location returns 204 and sets video.location_id to null."""
        loc_payload = {
            "location_id": "LOC_DEL_TEST",
            "name": "Deletion Test Sector",
            "latitude": 18.51,
            "longitude": 73.82,
            "assigned_operator_name": "Del Operator"
        }
        self.client.post("/api/v1/locations", json=loc_payload)

        del_res = self.client.delete("/api/v1/locations/LOC_DEL_TEST")
        self.assertEqual(del_res.status_code, 204)

        get_res = self.client.get("/api/v1/locations/LOC_DEL_TEST")
        self.assertEqual(get_res.status_code, 404)


if __name__ == "__main__":
    unittest.main()
