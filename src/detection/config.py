"""
Centralized Detection Configuration and Model Profiles
AI Pothole Detection & Government Escalation Platform — Phase 2/4
"""
from dataclasses import dataclass, field
import hashlib
import logging
import os
from pathlib import Path
from typing import Dict, Optional

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
logger = logging.getLogger(__name__)


class ModelUnavailableError(RuntimeError):
    """Raised when production model weights are absent or cannot be loaded."""
    pass


class ModelIntegrityError(RuntimeError):
    """Raised when model weights fail cryptographic SHA-256 verification."""
    pass


@dataclass(frozen=True)
class ModelProfile:
    """
    Immutable model profile defining operating hyperparameters and provenance
    for a specific trained model checkpoint.
    """
    model_id: str
    weights_path: Path
    conf_threshold: float
    iou_threshold: float
    image_size: int
    device: str
    expected_sha256: str
    class_mapping: Dict[int, str] = field(default_factory=lambda: {0: "pothole"})


# Production Profile: Baseline YOLO26s (Phase 2 Selected Model)
PHASE2_BASELINE_PROFILE = ModelProfile(
    model_id="baseline_yolo26s_attempt2",
    weights_path=Path(os.environ.get("YOLO_WEIGHTS_PATH", PROJECT_ROOT / "weights" / "best.pt")),
    conf_threshold=float(os.environ.get("YOLO_CONF_THRESHOLD", 0.70)),
    iou_threshold=float(os.environ.get("YOLO_IOU_THRESHOLD", 0.60)),
    image_size=640,
    device=os.environ.get("YOLO_DEVICE", "cpu"),
    expected_sha256="F636C46DA8CF44EF4D7AC0D9F763A2964DFD037240F0FDE8725CE5A5C2BF1D65",
    class_mapping={0: "pothole"},
)


def verify_model_weights_integrity(
    profile: Optional[ModelProfile] = None,
    verify_hash: bool = True,
) -> bool:
    """
    Verify that the weights file exists, is non-empty, and matches the expected SHA-256 hash.
    Raises ModelUnavailableError or ModelIntegrityError on failure.
    """
    target_profile = profile or PHASE2_BASELINE_PROFILE
    weights_path = target_profile.weights_path

    if not weights_path.is_file():
        raise ModelUnavailableError(
            f"Production model weights not found at: {weights_path}. "
            "Please ensure weights/best.pt is deployed."
        )

    if weights_path.stat().st_size == 0:
        raise ModelIntegrityError(f"Model weights file at {weights_path} is empty (0 bytes).")

    if verify_hash and target_profile.expected_sha256:
        sha256_hash = hashlib.sha256()
        with open(weights_path, "rb") as f:
            for byte_block in iter(lambda: f.read(65536), b""):
                sha256_hash.update(byte_block)
        actual_hash = sha256_hash.hexdigest().upper()
        expected = target_profile.expected_sha256.upper()

        if actual_hash != expected:
            raise ModelIntegrityError(
                f"Model weights SHA-256 mismatch for {weights_path}!\n"
                f"  Expected: {expected}\n"
                f"  Actual:   {actual_hash}"
            )

    return True


def get_production_detector(profile: Optional[ModelProfile] = None):
    """
    Factory function returning a configured YOLODetectionAdapter for the production profile.
    Imports YOLODetectionAdapter locally to avoid circular dependencies.
    """
    from src.detection.detector import YOLODetectionAdapter

    target_profile = profile or PHASE2_BASELINE_PROFILE
    verify_model_weights_integrity(target_profile, verify_hash=False)

    return YOLODetectionAdapter(
        weights_path=target_profile.weights_path,
        conf_threshold=target_profile.conf_threshold,
        iou_threshold=target_profile.iou_threshold,
        device=target_profile.device,
    )
