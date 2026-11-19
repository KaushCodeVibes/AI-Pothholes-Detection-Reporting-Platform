"""
Unit tests for Video Frame Extractor Module
AI Pothole Detection & Government Escalation Platform — Phase 3
"""
import unittest
from pathlib import Path
import tempfile
import cv2
import numpy as np

from src.video.extractor import (
    VideoFrameExtractor,
    ExtractionConfig,
    VideoMetadata,
    ExtractedFrame,
)


def create_synthetic_video(file_path: Path, width=320, height=240, fps=10.0, num_frames=20) -> Path:
    """
    Generate a lightweight synthetic MP4 video fixture using OpenCV.
    """
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(str(file_path), fourcc, fps, (width, height))
    for i in range(num_frames):
        # Create solid color frame with frame number drawn
        frame = np.zeros((height, width, 3), dtype=np.uint8)
        frame[:, :] = (i * 10 % 255, 128, 200)
        cv2.putText(frame, f"F{i}", (50, 120), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)
        out.write(frame)
    out.release()
    return file_path


class TestVideoFrameExtractor(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.temp_path = Path(self.temp_dir.name)
        self.video_path = self.temp_path / "synthetic_test.mp4"
        create_synthetic_video(self.video_path, width=320, height=240, fps=10.0, num_frames=20)
        self.extractor = VideoFrameExtractor()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_inspect_video(self):
        meta = self.extractor.inspect_video(self.video_path)
        self.assertEqual(meta.video_id, "synthetic_test")
        self.assertEqual(meta.width, 320)
        self.assertEqual(meta.height, 240)
        self.assertAlmostEqual(meta.fps, 10.0, places=1)
        self.assertEqual(meta.total_frames, 20)
        self.assertAlmostEqual(meta.duration_sec, 2.0, places=1)

    def test_extract_frames_interval_sampling(self):
        # 20 frames at 10 fps (2 seconds). Sampling 1.0s interval -> 2 frames (index 0 and 10)
        out_dir = self.temp_path / "output_frames"
        cfg = ExtractionConfig(sampling_interval_sec=1.0, output_format="jpg")

        meta, frames = self.extractor.extract_frames(self.video_path, out_dir, cfg)

        self.assertEqual(len(frames), 2)
        self.assertEqual(frames[0].frame_number, 0)
        self.assertEqual(frames[0].frame_id, "synthetic_test_f000000")
        self.assertAlmostEqual(frames[0].elapsed_time_sec, 0.0, places=3)
        self.assertTrue(Path(frames[0].file_path).exists())

        self.assertEqual(frames[1].frame_number, 10)
        self.assertEqual(frames[1].frame_id, "synthetic_test_f000010")
        self.assertAlmostEqual(frames[1].elapsed_time_sec, 1.0, places=3)
        self.assertTrue(Path(frames[1].file_path).exists())

        # Verify image readability and dimension
        img = cv2.imread(frames[0].file_path)
        self.assertIsNotNone(img)
        self.assertEqual(img.shape[0], 240)
        self.assertEqual(img.shape[1], 320)

    def test_extract_frames_step_sampling(self):
        # Sample every 5 frames -> frames 0, 5, 10, 15 (4 frames)
        out_dir = self.temp_path / "output_step"
        cfg = ExtractionConfig(sampling_step_frames=5, output_format="png")

        meta, frames = self.extractor.extract_frames(self.video_path, out_dir, cfg)

        self.assertEqual(len(frames), 4)
        extracted_indices = [f.frame_number for f in frames]
        self.assertEqual(extracted_indices, [0, 5, 10, 15])
        self.assertTrue(frames[0].file_path.endswith(".png"))

    def test_resizing_on_extraction(self):
        out_dir = self.temp_path / "output_resize"
        cfg = ExtractionConfig(target_resolution=(160, 120))

        meta, frames = self.extractor.extract_frames(self.video_path, out_dir, cfg)
        img = cv2.imread(frames[0].file_path)
        self.assertEqual(img.shape[0], 120)
        self.assertEqual(img.shape[1], 160)


if __name__ == "__main__":
    unittest.main()
