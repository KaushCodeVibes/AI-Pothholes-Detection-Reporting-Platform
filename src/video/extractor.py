"""
Video Frame Extraction Module
AI Pothole Detection & Government Escalation Platform — Phase 3

Provides:
- Video metadata inspection (resolution, fps, frame count, duration, codec)
- Configurable frame sampling (interval in seconds or frame step)
- Exact frame numbering & elapsed time computation
- Deterministic frame ID generation ({video_id}_f{frame_number:06d})
- Optional resolution resizing (preserves original by default)
- Configurable output format (.jpg / .png)
"""
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Tuple, List, Dict, Any
import logging
import cv2
import os

logger = logging.getLogger(__name__)


@dataclass
class ExtractionConfig:
    """Configuration for video frame sampling and output formats."""
    sampling_interval_sec: Optional[float] = 1.0  # Extract 1 frame per second by default
    sampling_step_frames: Optional[int] = None    # Sample every Nth frame (overrides interval_sec if set)
    output_format: str = "jpg"                   # "jpg" or "png"
    jpeg_quality: int = 95                       # JPEG compression quality [1-100]
    target_resolution: Optional[Tuple[int, int]] = None  # (width, height), None keeps original
    max_frames_to_extract: Optional[int] = None   # Optional cutoff for testing

    def __post_init__(self):
        self.output_format = self.output_format.lower().lstrip(".")
        if self.output_format not in ("jpg", "jpeg", "png"):
            raise ValueError(f"Unsupported image output format: {self.output_format}")
        if not (1 <= self.jpeg_quality <= 100):
            raise ValueError(f"JPEG quality must be between 1 and 100: {self.jpeg_quality}")


@dataclass
class VideoMetadata:
    """Technical metadata for a source video file."""
    video_id: str
    file_name: str
    file_path: str
    file_size_bytes: int
    width: int
    height: int
    fps: float
    total_frames: int
    duration_sec: float
    fourcc: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "video_id": self.video_id,
            "file_name": self.file_name,
            "file_path": self.file_path,
            "file_size_bytes": self.file_size_bytes,
            "width": self.width,
            "height": self.height,
            "fps": round(self.fps, 2),
            "total_frames": self.total_frames,
            "duration_sec": round(self.duration_sec, 2),
            "fourcc": self.fourcc,
        }


@dataclass
class ExtractedFrame:
    """Record of an extracted video frame."""
    video_id: str
    frame_id: str
    frame_number: int
    elapsed_time_sec: float
    image_width: int
    image_height: int
    file_path: str
    file_size_bytes: int

    def to_dict(self) -> Dict[str, Any]:
        return {
            "video_id": self.video_id,
            "frame_id": self.frame_id,
            "frame_number": self.frame_number,
            "elapsed_time_sec": round(self.elapsed_time_sec, 4),
            "image_width": self.image_width,
            "image_height": self.image_height,
            "file_path": self.file_path,
            "file_size_bytes": self.file_size_bytes,
        }


class VideoFrameExtractor:
    """
    Extracts frames from video files with exact timestamp and frame index tracking.
    """

    @staticmethod
    def inspect_video(video_path: Path, video_id: Optional[str] = None) -> VideoMetadata:
        """
        Extract video technical metadata using OpenCV VideoCapture.
        """
        video_path = Path(video_path).resolve()
        if not video_path.is_file():
            raise FileNotFoundError(f"Video file not found: {video_path}")

        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise ValueError(f"Could not open video file: {video_path}")

        try:
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            fps = float(cap.get(cv2.CAP_PROP_FPS))
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            duration = (total_frames / fps) if fps > 0 else 0.0

            fourcc_int = int(cap.get(cv2.CAP_PROP_FOURCC))
            fourcc_str = "".join([chr((fourcc_int >> 8 * i) & 0xFF) for i in range(4)]).strip()

            vid_id = video_id or video_path.stem

            return VideoMetadata(
                video_id=vid_id,
                file_name=video_path.name,
                file_path=str(video_path),
                file_size_bytes=video_path.stat().st_size,
                width=width,
                height=height,
                fps=fps,
                total_frames=total_frames,
                duration_sec=duration,
                fourcc=fourcc_str,
            )
        finally:
            cap.release()

    def extract_frames(
        self,
        video_path: Path,
        output_dir: Path,
        config: Optional[ExtractionConfig] = None,
        video_id: Optional[str] = None,
    ) -> Tuple[VideoMetadata, List[ExtractedFrame]]:
        """
        Extract sampled frames from video_path into output_dir.
        """
        cfg = config or ExtractionConfig()
        video_path = Path(video_path).resolve()
        metadata = self.inspect_video(video_path, video_id=video_id)

        target_dir = Path(output_dir) / metadata.video_id
        target_dir.mkdir(parents=True, exist_ok=True)

        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise ValueError(f"Failed to open video: {video_path}")

        # Compute sampling schedule
        # If sampling_step_frames is set, sample every N frames
        # Otherwise compute step from sampling_interval_sec * fps
        if cfg.sampling_step_frames is not None and cfg.sampling_step_frames > 0:
            step_frames = cfg.sampling_step_frames
        elif cfg.sampling_interval_sec is not None and cfg.sampling_interval_sec > 0:
            step_frames = max(1, int(round(cfg.sampling_interval_sec * metadata.fps)))
        else:
            step_frames = 1  # All frames

        logger.info(
            "Extracting video %s (FPS: %.2f, Total: %d, Step: %d frames)",
            metadata.video_id, metadata.fps, metadata.total_frames, step_frames
        )

        extracted_records: List[ExtractedFrame] = []
        frame_idx = 0

        # Encode parameters
        ext = "jpg" if cfg.output_format in ("jpg", "jpeg") else "png"
        encode_params = []
        if ext == "jpg":
            encode_params = [cv2.IMWRITE_JPEG_QUALITY, cfg.jpeg_quality]
        elif ext == "png":
            encode_params = [cv2.IMWRITE_PNG_COMPRESSION, 4]

        try:
            while True:
                ret, frame = cap.read()
                if not ret:
                    break

                if frame_idx % step_frames == 0:
                    # Calculate exact elapsed time in seconds
                    elapsed_sec = frame_idx / metadata.fps if metadata.fps > 0 else 0.0

                    # Resize if requested
                    out_img = frame
                    if cfg.target_resolution:
                        out_img = cv2.resize(
                            frame, cfg.target_resolution, interpolation=cv2.INTER_AREA
                        )

                    out_h, out_w = out_img.shape[:2]
                    frame_id = f"{metadata.video_id}_f{frame_idx:06d}"
                    out_filename = f"{frame_id}.{ext}"
                    out_filepath = target_dir / out_filename

                    success = cv2.imwrite(str(out_filepath), out_img, encode_params)
                    if not success:
                        raise IOError(f"Failed to write image: {out_filepath}")

                    file_size = out_filepath.stat().st_size
                    record = ExtractedFrame(
                        video_id=metadata.video_id,
                        frame_id=frame_id,
                        frame_number=frame_idx,
                        elapsed_time_sec=elapsed_sec,
                        image_width=out_w,
                        image_height=out_h,
                        file_path=str(out_filepath),
                        file_size_bytes=file_size,
                    )
                    extracted_records.append(record)

                    if cfg.max_frames_to_extract and len(extracted_records) >= cfg.max_frames_to_extract:
                        logger.info("Reached max_frames_to_extract limit (%d)", cfg.max_frames_to_extract)
                        break

                frame_idx += 1
        finally:
            cap.release()

        logger.info("Extracted %d frames from %s to %s", len(extracted_records), metadata.video_id, target_dir)
        return metadata, extracted_records
