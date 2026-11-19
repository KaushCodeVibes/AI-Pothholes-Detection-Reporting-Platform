"""
Unit tests for ByteTrack Tracker
AI Pothole Detection & Government Escalation Platform — Phase 4
"""
import unittest
import numpy as np

from src.detection.models import Detection
from src.tracking.byte_tracker import ByteTracker, calculate_iou_matrix, STrack


class TestByteTracker(unittest.TestCase):

    def setUp(self):
        STrack.reset_counter()
        self.tracker = ByteTracker(
            high_thresh=0.5,
            low_thresh=0.1,
            match_thresh_high=0.3,
            match_thresh_low=0.2,
            max_time_lost=5,
            min_hits=1,
        )

    def test_calculate_iou_matrix(self):
        b1 = np.array([[0, 0, 10, 10]], dtype=np.float32)
        b2 = np.array([[0, 0, 10, 10]], dtype=np.float32)
        iou = calculate_iou_matrix(b1, b2)
        self.assertAlmostEqual(float(iou[0, 0]), 1.0, places=4)

        b3 = np.array([[20, 20, 30, 30]], dtype=np.float32)
        iou_disjoint = calculate_iou_matrix(b1, b3)
        self.assertAlmostEqual(float(iou_disjoint[0, 0]), 0.0, places=4)

    def test_single_object_tracking_across_frames(self):
        # Move object smoothly across 5 frames
        track_ids = []
        for i in range(5):
            det = Detection(
                frame_id=f"vidA_f{i:03d}",
                video_id="vidA",
                frame_number=i,
                timestamp_sec=i * 0.1,
                bbox=(100.0 + i * 2, 100.0 + i * 2, 150.0 + i * 2, 150.0 + i * 2),
                confidence=0.85,
            )
            tracked = self.tracker.update([det])
            self.assertEqual(len(tracked), 1)
            track_ids.append(tracked[0].track_id)

        # All frames must share the exact same track ID
        self.assertEqual(len(set(track_ids)), 1)
        self.assertEqual(track_ids[0], 1)

    def test_multiple_distinct_objects_in_same_frame(self):
        # Two distinct objects far apart in frame 0 and frame 1
        d1_f0 = Detection("vidA_f0", "vidA", 0, 0.0, (10.0, 10.0, 50.0, 50.0), 0.8)
        d2_f0 = Detection("vidA_f0", "vidA", 0, 0.0, (300.0, 300.0, 350.0, 350.0), 0.9)

        tracked_f0 = self.tracker.update([d1_f0, d2_f0])
        self.assertEqual(len(tracked_f0), 2)
        ids_f0 = {t.track_id for t in tracked_f0}
        self.assertEqual(len(ids_f0), 2)

        # Frame 1
        d1_f1 = Detection("vidA_f1", "vidA", 1, 0.1, (12.0, 12.0, 52.0, 52.0), 0.82)
        d2_f1 = Detection("vidA_f1", "vidA", 1, 0.1, (302.0, 302.0, 352.0, 352.0), 0.88)

        tracked_f1 = self.tracker.update([d1_f1, d2_f1])
        self.assertEqual(len(tracked_f1), 2)
        ids_f1 = {t.track_id for t in tracked_f1}

        # Track IDs must persist for both distinct objects
        self.assertEqual(ids_f0, ids_f1)

    def test_temporary_missed_detection_recovery(self):
        # Frame 0: detection present
        d0 = Detection("vidA_f0", "vidA", 0, 0.0, (100.0, 100.0, 150.0, 150.0), 0.85)
        tr0 = self.tracker.update([d0])
        init_id = tr0[0].track_id

        # Frame 1: missed detection (no detection)
        tr1 = self.tracker.update([])
        self.assertEqual(len(tr1), 0)

        # Frame 2: detection reappears slightly moved
        d2 = Detection("vidA_f2", "vidA", 2, 0.2, (104.0, 104.0, 154.0, 154.0), 0.80)
        tr2 = self.tracker.update([d2])
        self.assertEqual(len(tr2), 1)

        # Must recover original track ID despite the 1-frame gap
        self.assertEqual(tr2[0].track_id, init_id)

    def test_tracker_reset_between_videos(self):
        # Video 1
        d_v1 = Detection("vid1_f0", "vid1", 0, 0.0, (50.0, 50.0, 90.0, 90.0), 0.8)
        tr_v1 = self.tracker.update([d_v1])
        self.assertEqual(tr_v1[0].global_track_id, "vid1_track_1")

        # Explicit reset or video switch
        self.tracker.reset()

        # Video 2 starts
        d_v2 = Detection("vid2_f0", "vid2", 0, 0.0, (50.0, 50.0, 90.0, 90.0), 0.8)
        tr_v2 = self.tracker.update([d_v2])

        # Global track ID must reflect new video ID, never confusing tracks across videos
        self.assertEqual(tr_v2[0].global_track_id, "vid2_track_1")
        self.assertNotEqual(tr_v1[0].global_track_id, tr_v2[0].global_track_id)


if __name__ == "__main__":
    unittest.main()
