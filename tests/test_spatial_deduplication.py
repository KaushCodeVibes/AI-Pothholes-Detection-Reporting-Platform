"""
Unit tests for Spatial Deduplication Engine
AI Pothole Detection & Government Escalation Platform — Phase 4
"""
import unittest

from src.deduplication.spatial import (
    haversine_distance_meters,
    SpatialDeduplicator,
    CandidateDuplicateGroup,
)
from src.tracking.models import TrackObservation


def create_dummy_observation(
    obs_id: str,
    video_id: str,
    lat: float = None,
    lon: float = None,
    sync_status: str = "EXACT_MATCH",
) -> TrackObservation:
    return TrackObservation(
        observation_id=obs_id,
        video_id=video_id,
        track_id=1,
        global_track_id=f"{video_id}_track_1",
        first_frame_number=0,
        last_frame_number=2,
        first_frame_id=f"{video_id}_f0",
        last_frame_id=f"{video_id}_f2",
        detection_count=3,
        first_timestamp_sec=0.0,
        last_timestamp_sec=0.2,
        duration_sec=0.2,
        avg_confidence=0.85,
        max_confidence=0.90,
        best_frame_id=f"{video_id}_f1",
        best_bbox=(100.0, 100.0, 150.0, 150.0),
        bbox_history=[],
        gps_sync_statuses=[sync_status],
        representative_latitude=lat,
        representative_longitude=lon,
        representative_altitude_m=920.0,
        provisional_confidence_radius_m=8.5,
        vehicle_gps_observations=[],
    )


class TestSpatialDeduplication(unittest.TestCase):

    def test_haversine_identical_points(self):
        d = haversine_distance_meters(12.9716, 77.5946, 12.9716, 77.5946)
        self.assertAlmostEqual(d, 0.0, places=3)

    def test_haversine_known_displacement(self):
        # Displacement of ~0.0001 deg latitude is approximately 11.1 meters
        d = haversine_distance_meters(12.9716, 77.5946, 12.9717, 77.5946)
        self.assertGreater(d, 10.0)
        self.assertLess(d, 12.5)

    def test_clustering_cross_video_close_observations(self):
        # Two observations from different videos situated ~8 meters apart
        # (delta lat = 0.00007 deg ≈ 7.8 meters)
        obs1 = create_dummy_observation("obs_vid1_01", "video_run_1", 12.97160, 77.59460)
        obs2 = create_dummy_observation("obs_vid2_01", "video_run_2", 12.97167, 77.59460)

        dedup = SpatialDeduplicator(max_distance_meters=20.0)
        groups, uniques, unmatchables = dedup.cluster_observations([obs1, obs2])

        self.assertEqual(len(groups), 1)
        self.assertEqual(len(uniques), 0)
        self.assertEqual(len(unmatchables), 0)

        grp = groups[0]
        self.assertEqual(grp.member_count, 2)
        self.assertTrue(grp.is_cross_video)
        self.assertIn("video_run_1", grp.video_ids)
        self.assertIn("video_run_2", grp.video_ids)
        self.assertLessEqual(grp.max_pairwise_distance_m, 20.0)
        self.assertIn("Vehicle GPS location != exact road defect position", grp.safety_disclaimer)

    def test_distinct_observations_remain_separate(self):
        # Two observations situated 60 meters apart (> 20.0m threshold)
        # 0.0005 deg lat ≈ 55.6 meters
        obs1 = create_dummy_observation("obs1", "video1", 12.97160, 77.59460)
        obs2 = create_dummy_observation("obs2", "video2", 12.97215, 77.59460)

        dedup = SpatialDeduplicator(max_distance_meters=20.0)
        groups, uniques, unmatchables = dedup.cluster_observations([obs1, obs2])

        self.assertEqual(len(groups), 0)
        self.assertEqual(len(uniques), 2)
        self.assertEqual(len(unmatchables), 0)

    def test_observations_with_insufficient_gps_are_unmatchable(self):
        # One observation with valid GPS, two with NO_GPS_DATA or UNRELIABLE_DELTA
        obs_valid = create_dummy_observation("obs_valid", "vid1", 12.9716, 77.5946, "EXACT_MATCH")
        obs_no_gps = create_dummy_observation("obs_no_gps", "vid2", None, None, "NO_GPS_DATA")
        obs_unreliable = create_dummy_observation("obs_unrel", "vid3", 12.9716, 77.5946, "UNRELIABLE_DELTA")

        dedup = SpatialDeduplicator(max_distance_meters=20.0)
        groups, uniques, unmatchables = dedup.cluster_observations([obs_valid, obs_no_gps, obs_unreliable])

        self.assertEqual(len(groups), 0)
        self.assertEqual(len(uniques), 1)
        self.assertEqual(uniques[0].observation_id, "obs_valid")
        self.assertEqual(len(unmatchables), 2)
        unmatchable_ids = {o.observation_id for o in unmatchables}
        self.assertIn("obs_no_gps", unmatchable_ids)
        self.assertIn("obs_unrel", unmatchable_ids)


if __name__ == "__main__":
    unittest.main()
