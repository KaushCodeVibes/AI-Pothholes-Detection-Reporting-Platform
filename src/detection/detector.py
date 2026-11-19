"""
Modular Detection Interface & Model Adapters
AI Pothole Detection & Government Escalation Platform — Phase 4

Supports:
- BaseDetector interface
- YOLODetectionAdapter for Phase 2 trained YOLO26s model
- MockDetector for zero-dependency offline simulation & testing
"""
from abc import ABC, abstractmethod
from pathlib import Path
from typing import List, Dict, Optional, Tuple, Any, Union
import logging
import numpy as np

from .models import Detection

logger = logging.getLogger(__name__)


class BaseDetector(ABC):
    """Abstract base class for pothole object detection."""

    @abstractmethod
    def detect_frame(
        self,
        frame_img: Optional[np.ndarray],
        frame_id: str,
        video_id: str,
        frame_number: int,
        timestamp_sec: float,
    ) -> List[Detection]:
        """Run detection on a single video frame."""
        pass


class YOLODetectionAdapter(BaseDetector):
    """
    Adapter for custom-trained YOLO model (e.g. YOLO26s best.pt from Phase 2).
    
    Safety rule: If custom weights are not present, do NOT substitute pretrained models
    or download unverified weights. Inform the user that Phase 2 training is ongoing.
    """

    def __init__(
        self,
        weights_path: Optional[Union[str, Path]] = None,
        conf_threshold: float = 0.25,
        iou_threshold: float = 0.45,
        device: str = "cpu",
    ):
        self.weights_path = Path(weights_path) if weights_path else None
        self.conf_threshold = conf_threshold
        self.iou_threshold = iou_threshold
        self.device = device
        self.model = None

        if self.weights_path and self.weights_path.is_file():
            self._load_model()
        else:
            logger.info(
                "YOLO weights not provided or not found at %s. Adapter in placeholder state pending Phase 2 completion.",
                self.weights_path
            )

    def _load_model(self):
        try:
            from ultralytics import YOLO
            logger.info("Loading custom YOLO weights from: %s", self.weights_path)
            self.model = YOLO(str(self.weights_path))
        except Exception as e:
            logger.error("Failed to load YOLO model: %s", e)
            raise RuntimeError(f"Failed to load YOLO model from {self.weights_path}: {e}") from e

    def is_available(self) -> bool:
        return self.model is not None

    def detect_frame(
        self,
        frame_img: Optional[np.ndarray],
        frame_id: str,
        video_id: str,
        frame_number: int,
        timestamp_sec: float,
    ) -> List[Detection]:
        if not self.is_available():
            raise FileNotFoundError(
                f"Custom YOLO model weights not available at '{self.weights_path}'. "
                "Phase 2 custom training is ongoing separately on the college workstation. "
                "Use MockDetector for testing and simulation in this environment."
            )

        if frame_img is None:
            raise ValueError(f"frame_img cannot be None when running real YOLO inference on {frame_id}")

        results = self.model.predict(
            source=frame_img,
            conf=self.conf_threshold,
            iou=self.iou_threshold,
            device=self.device,
            verbose=False,
        )

        detections: List[Detection] = []
        if not results or len(results) == 0:
            return detections

        r = results[0]
        boxes = r.boxes
        if boxes is None or len(boxes) == 0:
            return detections

        xyxy = boxes.xyxy.cpu().numpy()
        confs = boxes.conf.cpu().numpy()
        classes = boxes.cls.cpu().numpy()

        for i in range(len(xyxy)):
            box = xyxy[i]
            conf = float(confs[i])
            cls_id = int(classes[i])
            cls_name = r.names.get(cls_id, "pothole") if hasattr(r, "names") else "pothole"

            # Filter for pothole class
            if cls_name == "pothole" or cls_id == 0:
                detections.append(
                    Detection(
                        frame_id=frame_id,
                        video_id=video_id,
                        frame_number=frame_number,
                        timestamp_sec=timestamp_sec,
                        bbox=(float(box[0]), float(box[1]), float(box[2]), float(box[3])),
                        confidence=conf,
                        class_id=cls_id,
                        class_name=cls_name,
                    )
                )

        return detections


class MockDetector(BaseDetector):
    """
    Deterministic Mock Detector for unit testing, offline verification, and pipeline validation.
    """

    def __init__(
        self,
        predefined_detections: Optional[Dict[str, List[Detection]]] = None,
        detection_rate: float = 0.0,
        potholes_per_detection: int = 1,
    ):
        """
        Args:
            predefined_detections: Dict mapping frame_id -> List of Detection objects.
            detection_rate: Rate (0.0 to 1.0) of generating synthetic detections if not predefined.
            potholes_per_detection: Number of potholes per detected frame.
        """
        self.detections_by_frame: Dict[str, List[Detection]] = predefined_detections or {}
        self.detection_rate = detection_rate
        self.potholes_per_detection = potholes_per_detection

    def set_frame_detections(self, frame_id: str, detections: List[Detection]):
        self.detections_by_frame[frame_id] = detections

    def detect_frame(
        self,
        frame_img: Optional[np.ndarray],
        frame_id: str,
        video_id: str,
        frame_number: int,
        timestamp_sec: float,
    ) -> List[Detection]:
        if frame_id in self.detections_by_frame:
            return self.detections_by_frame[frame_id]

        if self.detection_rate > 0.0:
            step = max(1, int(round(1.0 / self.detection_rate)))
            if frame_number % step == 0:
                dets = []
                for p in range(self.potholes_per_detection):
                    offset = float(p * 30)
                    dets.append(
                        Detection(
                            frame_id=frame_id,
                            video_id=video_id,
                            frame_number=frame_number,
                            timestamp_sec=timestamp_sec,
                            bbox=(50.0 + offset, 50.0 + offset, 150.0 + offset, 150.0 + offset),
                            confidence=0.85,
                            class_id=0,
                            class_name="pothole",
                        )
                    )
                return dets

        return []
