"""
ByteTrack: Two-Stage Multi-Object Tracker
AI Pothole Detection & Government Escalation Platform — Phase 4

Pure Python + SciPy implementation using Hungarian assignment (linear_sum_assignment).
Zero external C++ compilation dependencies. Highly configurable and deterministic.
"""
from typing import List, Tuple, Dict, Optional, Any
import numpy as np
from scipy.optimize import linear_sum_assignment

from ..detection.models import Detection
from .models import TrackState, TrackedDetection


def calculate_iou_matrix(boxes_a: np.ndarray, boxes_b: np.ndarray) -> np.ndarray:
    """
    Compute pairwise Intersection over Union (IoU) matrix.
    boxes_a: (N, 4) in (x1, y1, x2, y2)
    boxes_b: (M, 4) in (x1, y1, x2, y2)
    Returns: (N, M) IoU matrix with values in [0.0, 1.0]
    """
    if len(boxes_a) == 0 or len(boxes_b) == 0:
        return np.zeros((len(boxes_a), len(boxes_b)), dtype=np.float32)

    # Intersection
    x1 = np.maximum(boxes_a[:, None, 0], boxes_b[None, :, 0])
    y1 = np.maximum(boxes_a[:, None, 1], boxes_b[None, :, 1])
    x2 = np.minimum(boxes_a[:, None, 2], boxes_b[None, :, 2])
    y2 = np.minimum(boxes_a[:, None, 3], boxes_b[None, :, 3])

    intersection_w = np.maximum(0.0, x2 - x1)
    intersection_h = np.maximum(0.0, y2 - y1)
    intersection_area = intersection_w * intersection_h

    # Areas
    area_a = (boxes_a[:, 2] - boxes_a[:, 0]) * (boxes_a[:, 3] - boxes_a[:, 1])
    area_b = (boxes_b[:, 2] - boxes_b[:, 0]) * (boxes_b[:, 3] - boxes_b[:, 1])

    union_area = area_a[:, None] + area_b[None, :] - intersection_area
    union_area = np.maximum(union_area, 1e-6)

    return intersection_area / union_area


class STrack:
    """Single Object Tracklet maintaining trajectory and motion state."""

    _count = 0

    def __init__(self, detection: Detection, min_hits: int = 1):
        STrack._count += 1
        self.track_id = STrack._count
        self.video_id = detection.video_id
        self.global_track_id = f"{self.video_id}_track_{self.track_id}"
        self.bbox: Tuple[float, float, float, float] = detection.bbox
        self.score: float = detection.confidence
        self.state: TrackState = TrackState.TRACKED if min_hits <= 1 else TrackState.NEW
        self.is_activated: bool = (min_hits <= 1)

        self.start_frame: int = detection.frame_number
        self.last_frame: int = detection.frame_number
        self.hits: int = 1
        self.lost_frames: int = 0

        # Motion state: [vx, vy]
        self.vx: float = 0.0
        self.vy: float = 0.0

        # Detection history
        self.history: List[Detection] = [detection]

    @property
    def center(self) -> Tuple[float, float]:
        x1, y1, x2, y2 = self.bbox
        return ((x1 + x2) / 2.0, (y1 + y2) / 2.0)

    def predict(self):
        """Predict bounding box location using constant velocity model."""
        x1, y1, x2, y2 = self.bbox
        w = x2 - x1
        h = y2 - y1
        cx, cy = self.center
        pred_cx = cx + self.vx
        pred_cy = cy + self.vy
        self.bbox = (
            pred_cx - w / 2.0,
            pred_cy - h / 2.0,
            pred_cx + w / 2.0,
            pred_cy + h / 2.0,
        )

    def update(self, detection: Detection, min_hits: int = 1):
        """Update tracklet with a newly matched detection."""
        new_cx, new_cy = (
            (detection.bbox[0] + detection.bbox[2]) / 2.0,
            (detection.bbox[1] + detection.bbox[3]) / 2.0,
        )
        old_cx, old_cy = self.center

        # Update smoothed velocity (alpha = 0.5)
        self.vx = 0.5 * self.vx + 0.5 * (new_cx - old_cx)
        self.vy = 0.5 * self.vy + 0.5 * (new_cy - old_cy)

        self.bbox = detection.bbox
        self.score = detection.confidence
        self.last_frame = detection.frame_number
        self.hits += 1
        self.lost_frames = 0
        self.history.append(detection)

        if self.hits >= min_hits:
            self.state = TrackState.TRACKED
            self.is_activated = True

    def mark_lost(self):
        self.lost_frames += 1
        self.state = TrackState.LOST

    def mark_removed(self):
        self.state = TrackState.REMOVED

    @classmethod
    def reset_counter(cls):
        cls._count = 0


class ByteTracker:
    """
    ByteTrack implementation for within-video multi-object tracking.
    """

    def __init__(
        self,
        high_thresh: float = 0.4,
        low_thresh: float = 0.1,
        match_thresh_high: float = 0.3,
        match_thresh_low: float = 0.2,
        max_time_lost: int = 30,
        min_hits: int = 1,
    ):
        """
        Args:
            high_thresh: Score threshold for high-confidence detection tier.
            low_thresh: Minimum score threshold for low-confidence tier.
            match_thresh_high: IoU threshold for matching high-confidence detections.
            match_thresh_low: IoU threshold for matching low-confidence detections.
            max_time_lost: Maximum frames a track is kept before being removed.
            min_hits: Number of consecutive detections required to confirm track.
        """
        self.high_thresh = high_thresh
        self.low_thresh = low_thresh
        self.match_thresh_high = match_thresh_high
        self.match_thresh_low = match_thresh_low
        self.max_time_lost = max_time_lost
        self.min_hits = min_hits

        self.tracked_stracks: List[STrack] = []
        self.lost_stracks: List[STrack] = []
        self.removed_stracks: List[STrack] = []
        self.frame_id: int = 0
        self.current_video_id: Optional[str] = None

    def reset(self):
        """Reset tracker state completely (must be called when switching videos)."""
        self.tracked_stracks = []
        self.lost_stracks = []
        self.removed_stracks = []
        self.frame_id = 0
        self.current_video_id = None
        STrack.reset_counter()

    def update(self, detections: List[Detection]) -> List[TrackedDetection]:
        """
        Process detections for current frame and return active tracked detections.
        """
        self.frame_id += 1

        if detections:
            video_id = detections[0].video_id
            if self.current_video_id is not None and self.current_video_id != video_id:
                # Video switch detected - reset tracker
                self.reset()
            self.current_video_id = video_id

        # 1. Partition detections into high and low confidence
        high_dets: List[Detection] = []
        low_dets: List[Detection] = []
        for d in detections:
            if d.confidence >= self.high_thresh:
                high_dets.append(d)
            elif d.confidence >= self.low_thresh:
                low_dets.append(d)

        # 2. Predict next positions for all active and lost tracks
        for s in self.tracked_stracks:
            s.predict()
        for s in self.lost_stracks:
            s.predict()

        # Combine tracked and lost tracks for first association
        candidate_tracks = self.tracked_stracks + self.lost_stracks

        # --- Association 1: Match candidate tracks with high-confidence detections ---
        matched_tracks_1, unmatched_tracks_1, unmatched_high_dets = self._match(
            candidate_tracks, high_dets, self.match_thresh_high
        )

        # Update matched tracks
        for track, det in matched_tracks_1:
            track.update(det, min_hits=self.min_hits)

        # --- Association 2: Match remaining tracks with low-confidence detections ---
        unmatched_active_tracks = [t for t in unmatched_tracks_1 if t.state == TrackState.TRACKED]
        matched_tracks_2, unmatched_tracks_2, _ = self._match(
            unmatched_active_tracks, low_dets, self.match_thresh_low
        )

        for track, det in matched_tracks_2:
            track.update(det, min_hits=self.min_hits)

        # Tracks unmatched after both passes are marked lost or removed
        final_unmatched = [t for t in unmatched_active_tracks if t not in [m[0] for m in matched_tracks_2]]
        for track in final_unmatched:
            track.mark_lost()

        # Handle previously lost tracks that were not matched
        for track in self.lost_stracks:
            if track in unmatched_tracks_1:
                track.mark_lost()

        # --- Init new tracks from unmatched high-confidence detections ---
        new_tracks: List[STrack] = []
        for det in unmatched_high_dets:
            new_track = STrack(det, min_hits=self.min_hits)
            new_tracks.append(new_track)

        # --- Rebalance track pools ---
        all_tracks = list(dict.fromkeys(
            [t for t, _ in matched_tracks_1] +
            [t for t, _ in matched_tracks_2] +
            new_tracks +
            final_unmatched +
            self.lost_stracks
        ))

        self.tracked_stracks = []
        self.lost_stracks = []
        for t in all_tracks:
            if t.state == TrackState.TRACKED:
                self.tracked_stracks.append(t)
            elif t.state == TrackState.LOST:
                if t.lost_frames > self.max_time_lost:
                    t.mark_removed()
                    self.removed_stracks.append(t)
                else:
                    self.lost_stracks.append(t)
            elif t.state == TrackState.REMOVED:
                self.removed_stracks.append(t)

        # Build output list of confirmed tracked detections for this frame
        output: List[TrackedDetection] = []
        for t in self.tracked_stracks:
            if t.history and t.last_frame == (detections[0].frame_number if detections else -1):
                latest_det = t.history[-1]
                output.append(
                    TrackedDetection(
                        detection=latest_det,
                        track_id=t.track_id,
                        global_track_id=t.global_track_id,
                        state=t.state,
                    )
                )

        return output

    def get_all_completed_and_active_tracks(self) -> List[STrack]:
        """Return all tracks (active, lost, removed) created during the session."""
        seen = {}
        for t in (self.tracked_stracks + self.lost_stracks + self.removed_stracks):
            seen[t.track_id] = t
        return list(seen.values())

    @staticmethod
    def _match(
        tracks: List[STrack], detections: List[Detection], thresh: float
    ) -> Tuple[List[Tuple[STrack, Detection]], List[STrack], List[Detection]]:
        if len(tracks) == 0 or len(detections) == 0:
            return [], tracks, detections

        track_boxes = np.array([t.bbox for t in tracks], dtype=np.float32)
        det_boxes = np.array([d.bbox for d in detections], dtype=np.float32)

        iou_mat = calculate_iou_matrix(track_boxes, det_boxes)
        # Cost is 1.0 - IoU
        cost_mat = 1.0 - iou_mat

        row_indices, col_indices = linear_sum_assignment(cost_mat)

        matched: List[Tuple[STrack, Detection]] = []
        unmatched_tracks = set(range(len(tracks)))
        unmatched_dets = set(range(len(detections)))

        for r, c in zip(row_indices, col_indices):
            if iou_mat[r, c] >= thresh:
                matched.append((tracks[r], detections[c]))
                unmatched_tracks.discard(r)
                unmatched_dets.discard(c)

        return (
            matched,
            [tracks[i] for i in sorted(unmatched_tracks)],
            [detections[j] for j in sorted(unmatched_dets)],
        )
