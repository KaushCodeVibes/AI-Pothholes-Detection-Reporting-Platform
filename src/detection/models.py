"""
Detection Data Models
AI Pothole Detection & Government Escalation Platform — Phase 4
"""
from dataclasses import dataclass, field
from typing import Tuple, Dict, Any, List, Optional


@dataclass(frozen=True)
class Detection:
    """
    Single bounding box detection on an individual video frame.
    
    Coordinates (x1, y1, x2, y2) are in pixel units (0-based) relative to original frame resolution:
    - 0 <= x1 < x2 <= image_width
    - 0 <= y1 < y2 <= image_height
    """
    frame_id: str
    video_id: str
    frame_number: int
    timestamp_sec: float
    bbox: Tuple[float, float, float, float]  # (x1, y1, x2, y2)
    confidence: float
    class_id: int = 0
    class_name: str = "pothole"

    def __post_init__(self):
        if not (0.0 <= self.confidence <= 1.0):
            raise ValueError(f"Confidence must be within [0.0, 1.0], got {self.confidence}")
        x1, y1, x2, y2 = self.bbox
        if x2 <= x1 or y2 <= y1:
            raise ValueError(f"Invalid bounding box coordinates (x1, y1, x2, y2): {self.bbox}")

    @property
    def x1(self) -> float:
        return self.bbox[0]

    @property
    def y1(self) -> float:
        return self.bbox[1]

    @property
    def x2(self) -> float:
        return self.bbox[2]

    @property
    def y2(self) -> float:
        return self.bbox[3]

    @property
    def width(self) -> float:
        return self.x2 - self.x1

    @property
    def height(self) -> float:
        return self.y2 - self.y1

    @property
    def area(self) -> float:
        return self.width * self.height

    def to_dict(self) -> Dict[str, Any]:
        return {
            "frame_id": self.frame_id,
            "video_id": self.video_id,
            "frame_number": self.frame_number,
            "timestamp_sec": round(self.timestamp_sec, 4),
            "bbox": [round(coord, 2) for coord in self.bbox],
            "confidence": round(self.confidence, 4),
            "class_id": self.class_id,
            "class_name": self.class_name,
            "width": round(self.width, 2),
            "height": round(self.height, 2),
            "area": round(self.area, 2),
        }
