"""
Detection Module for AI Pothole Detection & Government Escalation Platform
"""
from .models import Detection
from .detector import BaseDetector, YOLODetectionAdapter, MockDetector

__all__ = [
    "Detection",
    "BaseDetector",
    "YOLODetectionAdapter",
    "MockDetector",
]
