"""
Live Production Model Integration & Contract Verification Test
AI Pothole Detection & Government Escalation Platform — Phase 2/4

Tests the real trained YOLO26s checkpoint against the validation smoke image
`dataset_yolo/images/val/potholes157.png` to verify the PyTorch execution contract.
"""
import unittest
from pathlib import Path
import cv2

from src.detection.config import (
    PHASE2_BASELINE_PROFILE,
    verify_model_weights_integrity,
    get_production_detector,
    ModelUnavailableError,
    ModelProfile,
)
from src.detection.models import Detection


class TestProductionModelIntegration(unittest.TestCase):
    """Integration test suite for live YOLO26s production model execution."""

    @classmethod
    def setUpClass(cls):
        cls.project_root = Path(__file__).resolve().parent.parent
        cls.weights_path = cls.project_root / "weights" / "best.pt"
        cls.val_image_path = cls.project_root / "dataset_yolo" / "images" / "val" / "potholes157.png"

    def test_01_weights_file_and_hash_integrity(self):
        """Verify that weights/best.pt exists and matches the authoritative SHA-256 hash."""
        self.assertTrue(
            self.weights_path.is_file(),
            f"Production weights not found at {self.weights_path}",
        )
        self.assertGreater(
            self.weights_path.stat().st_size,
            20_000_000,
            "Weights file size is smaller than expected (~19.4 MB)",
        )
        # Cryptographic check
        integrity_ok = verify_model_weights_integrity(PHASE2_BASELINE_PROFILE, verify_hash=True)
        self.assertTrue(integrity_ok)

    def test_02_production_detector_factory_configuration(self):
        """Verify that get_production_detector creates an adapter with production thresholds."""
        detector = get_production_detector()
        self.assertTrue(detector.is_available())
        self.assertEqual(detector.conf_threshold, 0.70)
        self.assertEqual(detector.iou_threshold, 0.60)
        self.assertEqual(detector.device, "cpu")

    def test_03_mock_safety_missing_weights_raises_unavailable(self):
        """Verify that missing weights trigger ModelUnavailableError without silent mock fallback."""
        dummy_profile = ModelProfile(
            model_id="nonexistent_test",
            weights_path=Path("nonexistent/path/best.pt"),
            conf_threshold=0.70,
            iou_threshold=0.60,
            image_size=640,
            device="cpu",
            expected_sha256="",
        )
        with self.assertRaises(ModelUnavailableError):
            verify_model_weights_integrity(dummy_profile)

    def test_04_live_inference_contract_on_validation_image(self):
        """
        Execute live PyTorch forward pass on validation image potholes157.png
        and assert full contract compliance on detections.
        """
        self.assertTrue(
            self.val_image_path.is_file(),
            f"Validation smoke image not found at {self.val_image_path}",
        )

        img = cv2.imread(str(self.val_image_path))
        self.assertIsNotNone(img, "cv2.imread failed to load validation image")
        h, w, c = img.shape
        self.assertEqual(c, 3, "Image should have 3 color channels")

        detector = get_production_detector()
        detections = detector.detect_frame(
            frame_img=img,
            frame_id="smoke_val_potholes157",
            video_id="smoke_test_video",
            frame_number=42,
            timestamp_sec=1.4,
        )

        self.assertIsInstance(detections, list)

        # Inspect all returned detections
        for det in detections:
            self.assertIsInstance(det, Detection)
            self.assertEqual(det.frame_id, "smoke_val_potholes157")
            self.assertEqual(det.video_id, "smoke_test_video")
            self.assertEqual(det.frame_number, 42)
            self.assertEqual(det.timestamp_sec, 1.4)
            self.assertEqual(det.class_id, 0)
            self.assertEqual(det.class_name, "pothole")

            # Confidence assertions
            self.assertGreaterEqual(det.confidence, 0.70)
            self.assertLessEqual(det.confidence, 1.0)

            # Bounding box coordinates assertions
            x1, y1, x2, y2 = det.bbox
            self.assertGreaterEqual(x1, 0.0)
            self.assertGreaterEqual(y1, 0.0)
            self.assertLessEqual(x2, float(w))
            self.assertLessEqual(y2, float(h))
            self.assertGreater(x2, x1, "Bounding box x2 must be greater than x1")
            self.assertGreater(y2, y1, "Bounding box y2 must be greater than y1")
            self.assertGreater(det.area, 0.0)


if __name__ == "__main__":
    unittest.main()
