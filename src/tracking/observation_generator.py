"""
Track-Level Observation Generator
AI Pothole Detection & Government Escalation Platform — Phase 4

Converts frame-level tracklets into track-level observations with linked GPS metadata.
"""
from typing import List, Dict, Any, Optional
import numpy as np

from .models import TrackObservation
from .byte_tracker import STrack


class TrackObservationGenerator:
    """
    Synthesizes frame-level tracklets and Phase 3 GPS frame metadata into consolidated
    TrackObservation records.
    """

    @staticmethod
    def generate_observations(
        tracks: List[STrack],
        frame_metadata_lookup: Optional[Dict[str, Dict[str, Any]]] = None,
        min_detections: int = 1,
    ) -> List[TrackObservation]:
        """
        Generate TrackObservation list from tracks and frame metadata.
        
        Args:
            tracks: List of STrack objects from ByteTracker.
            frame_metadata_lookup: Dict mapping frame_id -> frame metadata dict from Phase 3.
            min_detections: Minimum detection count to qualify as an observation (filters 1-hit noise if > 1).
        """
        frame_meta = frame_metadata_lookup or {}
        observations: List[TrackObservation] = []

        for track in tracks:
            if len(track.history) < min_detections:
                continue

            video_id = track.video_id
            track_id = track.track_id
            obs_id = f"{video_id}_obs_{track_id:04d}"

            # Sort history by frame number
            sorted_history = sorted(track.history, key=lambda d: d.frame_number)
            first_det = sorted_history[0]
            last_det = sorted_history[-1]

            confidences = [d.confidence for d in sorted_history]
            avg_conf = float(np.mean(confidences))
            max_conf = float(np.max(confidences))
            best_det = max(sorted_history, key=lambda d: d.confidence)

            # Build bbox history
            bbox_history = [
                {
                    "frame_id": d.frame_id,
                    "frame_number": d.frame_number,
                    "timestamp_sec": round(d.timestamp_sec, 4),
                    "bbox": [round(c, 2) for c in d.bbox],
                    "confidence": round(d.confidence, 4),
                }
                for d in sorted_history
            ]

            # Correlate with GPS metadata
            gps_statuses = set()
            gps_readings = []
            valid_coords = []
            conf_radii = []

            for d in sorted_history:
                meta = frame_meta.get(d.frame_id)
                if meta:
                    status = meta.get("gps_sync_status", "NO_GPS_DATA")
                    gps_statuses.add(status)

                    lat = meta.get("latitude")
                    lon = meta.get("longitude")
                    alt = meta.get("altitude_m")
                    r_conf = meta.get("gps_confidence_radius_m")

                    if lat is not None and lon is not None:
                        valid_coords.append((lat, lon, alt, d.confidence))
                    if r_conf is not None:
                        conf_radii.append(r_conf)

                    gps_readings.append({
                        "frame_id": d.frame_id,
                        "timestamp_sec": d.timestamp_sec,
                        "latitude": lat,
                        "longitude": lon,
                        "altitude_m": alt,
                        "gps_sync_status": status,
                        "gps_confidence_radius_m": r_conf,
                    })

            # Representative location strategy:
            # Prefer coordinates of the highest-confidence frame; if none, average valid coords; else None
            rep_lat = None
            rep_lon = None
            rep_alt = None

            best_meta = frame_meta.get(best_det.frame_id)
            if best_meta and best_meta.get("latitude") is not None and best_meta.get("longitude") is not None:
                rep_lat = best_meta["latitude"]
                rep_lon = best_meta["longitude"]
                rep_alt = best_meta.get("altitude_m")
            elif valid_coords:
                rep_lat = float(np.mean([c[0] for c in valid_coords]))
                rep_lon = float(np.mean([c[1] for c in valid_coords]))
                alts = [c[2] for c in valid_coords if c[2] is not None]
                rep_alt = float(np.mean(alts)) if alts else None

            # Max provisional confidence radius (conservative uncertainty)
            provisional_radius = max(conf_radii) if conf_radii else None

            obs = TrackObservation(
                observation_id=obs_id,
                video_id=video_id,
                track_id=track_id,
                global_track_id=track.global_track_id,
                first_frame_number=first_det.frame_number,
                last_frame_number=last_det.frame_number,
                first_frame_id=first_det.frame_id,
                last_frame_id=last_det.frame_id,
                detection_count=len(sorted_history),
                first_timestamp_sec=first_det.timestamp_sec,
                last_timestamp_sec=last_det.timestamp_sec,
                duration_sec=last_det.timestamp_sec - first_det.timestamp_sec,
                avg_confidence=avg_conf,
                max_confidence=max_conf,
                best_frame_id=best_det.frame_id,
                best_bbox=best_det.bbox,
                bbox_history=bbox_history,
                gps_sync_statuses=sorted(list(gps_statuses)),
                representative_latitude=rep_lat,
                representative_longitude=rep_lon,
                representative_altitude_m=rep_alt,
                provisional_confidence_radius_m=provisional_radius,
                vehicle_gps_observations=gps_readings,
            )
            observations.append(obs)

        return observations
