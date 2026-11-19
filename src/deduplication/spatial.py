"""
Spatial Deduplication Engine
AI Pothole Detection & Government Escalation Platform — Phase 4

Identifies candidate duplicate observations of road surface defects across different videos
or recording passes using geospatial proximity and uncertainty weighting.

CRITICAL SAFETY GOVERNANCE:
- Vehicle GPS coordinates represent vehicle positions, NOT exact pothole defect positions.
- All candidate clusters are explicitly labeled as "provisional observation clusters".
- Original observation records are preserved with full provenance.
"""
from dataclasses import dataclass, field
from math import radians, sin, cos, asin, sqrt, atan2
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple, Set
import csv
import json
import logging
import numpy as np

from ..tracking.models import TrackObservation

logger = logging.getLogger(__name__)

EARTH_RADIUS_METERS = 6371000.0


def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great-circle distance between two points on the Earth's surface in meters.
    """
    phi1, phi2 = radians(lat1), radians(lat2)
    delta_phi = radians(lat2 - lat1)
    delta_lambda = radians(lon2 - lon1)

    a = sin(delta_phi / 2.0) ** 2 + cos(phi1) * cos(phi2) * sin(delta_lambda / 2.0) ** 2
    c = 2.0 * atan2(sqrt(a), sqrt(max(0.0, 1.0 - a)))
    return EARTH_RADIUS_METERS * c


@dataclass
class CandidateDuplicateGroup:
    """
    Cluster of track observations proposed as candidate observations of the same road defect.
    
    SAFETY RULE: This represents a candidate spatial cluster, NOT verified physical ground truth.
    """
    group_id: str
    member_count: int
    observation_ids: List[str]
    video_ids: List[str]
    is_cross_video: bool
    centroid_latitude: float
    centroid_longitude: float
    max_pairwise_distance_m: float
    match_confidence: str  # "PROVISIONAL_HIGH", "PROVISIONAL_MEDIUM", "PROVISIONAL_LOW"
    match_reason: str
    safety_disclaimer: str = (
        "Candidate duplicate group based on vehicle observation proximity. "
        "Vehicle GPS location != exact road defect position. "
        "Exact physical identity unverified without camera calibration or ground-truth survey."
    )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "group_id": self.group_id,
            "member_count": self.member_count,
            "observation_ids": self.observation_ids,
            "video_ids": self.video_ids,
            "is_cross_video": self.is_cross_video,
            "centroid_latitude": round(self.centroid_latitude, 7),
            "centroid_longitude": round(self.centroid_longitude, 7),
            "max_pairwise_distance_m": round(self.max_pairwise_distance_m, 2),
            "match_confidence": self.match_confidence,
            "match_reason": self.match_reason,
            "safety_disclaimer": self.safety_disclaimer,
        }


class SpatialDeduplicator:
    """
    Clusters track-level observations by spatial proximity using Haversine distance
    and GPS confidence thresholds.
    """

    def __init__(
        self,
        max_distance_meters: float = 20.0,
        require_synchronized_gps: bool = True,
    ):
        """
        Args:
            max_distance_meters: Maximum vehicle observation distance to consider two
                                 observations as candidate duplicates (default: 20.0m).
            require_synchronized_gps: If True, skips observations without valid GPS coordinates.
        """
        self.max_distance_meters = max_distance_meters
        self.require_synchronized_gps = require_synchronized_gps

    def cluster_observations(
        self,
        observations: List[TrackObservation]
    ) -> Tuple[List[CandidateDuplicateGroup], List[TrackObservation], List[TrackObservation]]:
        """
        Cluster observations into candidate duplicate groups.
        
        Returns:
            Tuple of:
            - candidate_groups: List of CandidateDuplicateGroup objects (groups with >= 2 members)
            - unique_observations: List of single observations with valid GPS that had no close neighbors
            - unmatchable_observations: List of observations lacking valid/sufficient GPS data
        """
        valid_obs: List[TrackObservation] = []
        unmatchable_obs: List[TrackObservation] = []

        for obs in observations:
            if (
                obs.representative_latitude is None or
                obs.representative_longitude is None or
                not any(s in ("EXACT_MATCH", "INTERPOLATED") for s in obs.gps_sync_statuses)
            ):
                unmatchable_obs.append(obs)
            else:
                valid_obs.append(obs)

        n = len(valid_obs)
        if n == 0:
            return [], [], unmatchable_obs

        # Build pairwise adjacency / distance graph
        # Using Disjoint Set Union (Union-Find)
        parent = list(range(n))

        def find(i):
            if parent[i] == i:
                return i
            parent[i] = find(parent[i])
            return parent[i]

        def union(i, j):
            root_i = find(i)
            root_j = find(j)
            if root_i != root_j:
                parent[root_i] = root_j

        pairwise_distances: Dict[Tuple[int, int], float] = {}

        for i in range(n):
            lat_i = valid_obs[i].representative_latitude
            lon_i = valid_obs[i].representative_longitude
            for j in range(i + 1, n):
                lat_j = valid_obs[j].representative_latitude
                lon_j = valid_obs[j].representative_longitude
                dist = haversine_distance_meters(lat_i, lon_i, lat_j, lon_j)
                pairwise_distances[(i, j)] = dist
                pairwise_distances[(j, i)] = dist

                if dist <= self.max_distance_meters:
                    union(i, j)

        # Group by root
        clusters: Dict[int, List[int]] = {}
        for i in range(n):
            root = find(i)
            clusters.setdefault(root, []).append(i)

        candidate_groups: List[CandidateDuplicateGroup] = []
        unique_obs: List[TrackObservation] = []
        group_counter = 1

        for root, member_indices in clusters.items():
            if len(member_indices) == 1:
                unique_obs.append(valid_obs[member_indices[0]])
                continue

            # Multi-member candidate group
            group_obs = [valid_obs[idx] for idx in member_indices]
            obs_ids = [o.observation_id for o in group_obs]
            v_ids = sorted(list(set(o.video_id for o in group_obs)))
            is_cross = len(v_ids) > 1

            lats = [o.representative_latitude for o in group_obs]
            lons = [o.representative_longitude for o in group_obs]
            cent_lat = float(np.mean(lats))
            cent_lon = float(np.mean(lons))

            # Max pairwise distance in cluster
            max_d = 0.0
            for a_idx in range(len(member_indices)):
                for b_idx in range(a_idx + 1, len(member_indices)):
                    idx_a = member_indices[a_idx]
                    idx_b = member_indices[b_idx]
                    d = pairwise_distances.get((idx_a, idx_b), 0.0)
                    if d > max_d:
                        max_d = d

            # Confidence level assessment
            # Based on how tight the cluster is relative to max_distance_meters
            if max_d <= (self.max_distance_meters * 0.4):
                match_conf = "PROVISIONAL_HIGH"
            elif max_d <= (self.max_distance_meters * 0.75):
                match_conf = "PROVISIONAL_MEDIUM"
            else:
                match_conf = "PROVISIONAL_LOW"

            reason = (
                f"{len(group_obs)} observations clustered within {max_d:.1f}m "
                f"(threshold: {self.max_distance_meters:.1f}m) across {len(v_ids)} video(s)."
            )

            grp = CandidateDuplicateGroup(
                group_id=f"DUP_GRP_{group_counter:04d}",
                member_count=len(group_obs),
                observation_ids=obs_ids,
                video_ids=v_ids,
                is_cross_video=is_cross,
                centroid_latitude=cent_lat,
                centroid_longitude=cent_lon,
                max_pairwise_distance_m=max_d,
                match_confidence=match_conf,
                match_reason=reason,
            )
            candidate_groups.append(grp)
            group_counter += 1

        return candidate_groups, unique_obs, unmatchable_obs

    def export_deduplication_results(
        self,
        candidate_groups: List[CandidateDuplicateGroup],
        unique_observations: List[TrackObservation],
        unmatchable_observations: List[TrackObservation],
        output_dir: Path,
    ) -> Dict[str, Any]:
        """
        Export candidate duplicate clusters, unique observations, and unmatchable items.
        """
        out_path = Path(output_dir)
        out_path.mkdir(parents=True, exist_ok=True)

        report_json_path = out_path / "spatial_deduplication_report.json"
        groups_csv_path = out_path / "candidate_duplicate_groups.csv"

        # Summary statistics calculation
        total_obs = sum(g.member_count for g in candidate_groups) + len(unique_observations) + len(unmatchable_observations)
        gps_matchable_count = sum(g.member_count for g in candidate_groups) + len(unique_observations)

        summary = {
            "deduplication_parameters": {
                "max_distance_meters": self.max_distance_meters,
                "require_synchronized_gps": self.require_synchronized_gps,
            },
            "statistics": {
                "total_observations_preserved": total_obs,
                "gps_matchable_observations_count": gps_matchable_count,
                "insufficient_gps_observations_count": len(unmatchable_observations),
                "candidate_duplicate_groups_count": len(candidate_groups),
                "observations_in_candidate_groups_count": sum(g.member_count for g in candidate_groups),
                "confirmed_unique_gps_observations_count": len(unique_observations),
            },
            "interpretation_notes": {
                "insufficient_gps_meaning": (
                    "Observations with missing, out-of-bounds, or unreliable GPS synchronization cannot be "
                    "spatially clustered. They are fully preserved in tracking records but excluded "
                    "from candidate duplicate grouping until reliable geographic coordinates become available."
                ),
                "candidate_group_meaning": (
                    "Clusters of observations sharing close vehicle observation proximity (<= threshold). "
                    "Represents candidate spatial proximity, not verified physical ground-truth identity."
                ),
            },
            "candidate_duplicate_groups": [g.to_dict() for g in candidate_groups],
            "unique_observation_ids": [o.observation_id for o in unique_observations],
            "unmatchable_observation_ids": [
                {
                    "observation_id": o.observation_id,
                    "video_id": o.video_id,
                    "gps_sync_statuses": o.gps_sync_statuses,
                    "reason": "Missing or unreliable GPS synchronization",
                }
                for o in unmatchable_observations
            ],
        }

        with open(report_json_path, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)

        # CSV Export for candidate groups
        if candidate_groups:
            with open(groups_csv_path, "w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(
                    f,
                    fieldnames=[
                        "group_id",
                        "member_count",
                        "is_cross_video",
                        "video_ids",
                        "observation_ids",
                        "centroid_latitude",
                        "centroid_longitude",
                        "max_pairwise_distance_m",
                        "match_confidence",
                        "match_reason",
                        "safety_disclaimer",
                    ],
                )
                writer.writeheader()
                for g in candidate_groups:
                    row = g.to_dict()
                    row["video_ids"] = ";".join(g.video_ids)
                    row["observation_ids"] = ";".join(g.observation_ids)
                    writer.writerow(row)

        return summary
