"""
Unit tests for Detection Models and Adapters
AI Pothole Detection & Government Escalation Platform — Phase 4
"""
import unittest
from pathlib import Path
import numpy as np

from src.detection.models import Detection
from src.detection.detector import YOLODetectionAdapter, MockDetector


class TestDetectionAdapter(unittest.TestCase):

    def test_valid_detection_creation(self):
        d = Detection(
            frame_id="vid1_f000000",
            video_id="vid1",
            frame_number=0,
            timestamp_sec=0.0,
            bbox=(100.0, 150.0, 200.0, 220.0),
            confidence=0.88,
            class_id=0,
            class_name="pothole",
        )
        self.assertEqual(d.width, 100.0)
        self.assertEqual(d.height, 70.0)
        self.assertEqual(d.area, 7000.0)

        d_dict = d.to_dict()
        self.assertEqual(d_dict["frame_id"], "vid1_f000000")
        self.assertEqual(d_dict["confidence"], 0.88)

    def test_invalid_confidence_raises(self):
        with self.assertRaises(ValueError):
            Detection(
                frame_id="f0",
                video_id="v0",
                frame_number=0,
                timestamp_sec=0.0,
                bbox=(10.0, 10.0, 50.0, 50.0),
                confidence=1.5,  # Invalid: > 1.0
            )

    def test_invalid_bbox_raises(self):
        with self.assertRaises(ValueError):
            Detection(
                frame_id="f0",
                video_id="v0",
                frame_number=0,
                timestamp_sec=0.0,
                bbox=(50.0, 50.0, 10.0, 10.0),  # x2 <= x1
                confidence=0.9,
            )

    def test_yolo_adapter_missing_weights_raises_informative_error(self):
        adapter = YOLODetectionAdapter(weights_path=Path("nonexistent/best.pt"))
        self.assertFalse(adapter.is_available())

        with self.assertRaises(FileNotFoundError) as ctx:
            dummy_img = np.zeros((100, 100, 3), dtype=np.uint8)
            adapter.detect_frame(dummy_img, "f0", "v0", 0, 0.0)

        self.assertIn("Phase 2 custom training is ongoing", str(ctx.exception))

    def test_mock_detector(self):
        det1 = Detection(
            frame_id="f0",
            video_id="v0",
            frame_number=0,
            timestamp_sec=0.0,
            bbox=(10.0, 10.0, 50.0, 50.0),
            confidence=0.9,
        )
        mock = MockDetector({"f0": [det1]})
        results = mock.detect_frame(None, "f0", "v0", 0, 0.0)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0].frame_id, "f0")

        # Unknown frame returns empty list
        results_empty = mock.detect_frame(None, "f999", "v0", 999, 99.9)
        self.assertEqual(len(results_empty), 0)


if __name__ == "__main__":
    unittest.main()
