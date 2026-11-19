"""
Unit tests for Track Observation Generator
AI Pothole Detection & Government Escalation Platform — Phase 4
"""
import unittest

from src.detection.models import Detection
from src.tracking.byte_tracker import STrack
from src.tracking.observation_generator import TrackObservationGenerator


class TestObservationGenerator(unittest.TestCase):

    def setUp(self):
        STrack.reset_counter()

    def test_generate_observation_with_gps(self):
        d0 = Detection("vidA_f0", "vidA", 0, 0.0, (100.0, 100.0, 150.0, 150.0), 0.70)
        d1 = Detection("vidA_f1", "vidA", 1, 0.1, (102.0, 102.0, 152.0, 152.0), 0.90)

        track = STrack(d0, min_hits=1)
        track.update(d1, min_hits=1)

        # Mock frame GPS metadata from Phase 3
        frame_meta = {
            "vidA_f0": {
                "latitude": 12.9716,
                "longitude": 77.5945,
                "altitude_m": 920.0,
                "gps_sync_status": "INTERPOLATED",
                "gps_confidence_radius_m": 10.5,
            },
            "vidA_f1": {
                "latitude": 12.9717,
                "longitude": 77.5946,
                "altitude_m": 920.2,
                "gps_sync_status": "EXACT_MATCH",
                "gps_confidence_radius_m": 8.0,
            },
        }

        obs_list = TrackObservationGenerator.generate_observations([track], frame_meta)
        self.assertEqual(len(obs_list), 1)

        obs = obs_list[0]
        self.assertEqual(obs.observation_id, "vidA_obs_0001")
        self.assertEqual(obs.detection_count, 2)
        self.assertAlmostEqual(obs.avg_confidence, 0.80, places=2)
        self.assertAlmostEqual(obs.max_confidence, 0.90, places=2)
        self.assertEqual(obs.best_frame_id, "vidA_f1")

        # Representative coordinates should favor best frame (vidA_f1 at max confidence 0.90)
        self.assertAlmostEqual(obs.representative_latitude, 12.9717, places=4)
        self.assertAlmostEqual(obs.representative_longitude, 77.5946, places=4)
        self.assertIn("Vehicle position != exact road defect position", obs.notes)

    def test_generate_observation_without_gps(self):
        d0 = Detection("vidB_f0", "vidB", 0, 0.0, (50.0, 50.0, 90.0, 90.0), 0.85)
        track = STrack(d0, min_hits=1)

        # Frame metadata with NO_GPS_DATA
        frame_meta = {
            "vidB_f0": {
                "latitude": None,
                "longitude": None,
                "gps_sync_status": "NO_GPS_DATA",
            }
        }

        obs_list = TrackObservationGenerator.generate_observations([track], frame_meta)
        self.assertEqual(len(obs_list), 1)
        obs = obs_list[0]

        self.assertIsNone(obs.representative_latitude)
        self.assertIsNone(obs.representative_longitude)
        self.assertEqual(obs.gps_sync_statuses, ["NO_GPS_DATA"])


if __name__ == "__main__":
    unittest.main()
