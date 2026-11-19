"""
Modular GPS Parsers for GPX and CSV tracks
AI Pothole Detection & Government Escalation Platform — Phase 3

Zero third-party dependencies: uses standard library xml.etree.ElementTree, csv, datetime.
"""
from abc import ABC, abstractmethod
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Union, Optional, Dict
import csv
import logging
import xml.etree.ElementTree as ET

from .models import GPSPoint

logger = logging.getLogger(__name__)


def parse_iso_or_epoch_timestamp(ts_str: str, default_tz: timezone = timezone.utc) -> datetime:
    """
    Parse a timestamp string in ISO 8601 or numeric Unix epoch (seconds or ms).
    Guarantees returned datetime is timezone-aware.
    """
    ts_str = ts_str.strip()
    # Check if numeric epoch
    try:
        val = float(ts_str)
        # If > 1e11 it's likely milliseconds
        if val > 1e11:
            val = val / 1000.0
        return datetime.fromtimestamp(val, tz=default_tz)
    except ValueError:
        pass

    # Standard ISO 8601 parsing
    # Replace trailing 'Z' with '+00:00' for Python fromisoformat compatibility
    if ts_str.endswith("Z"):
        ts_str = ts_str[:-1] + "+00:00"
    
    dt = datetime.fromisoformat(ts_str)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=default_tz)
    return dt


class BaseGPSParser(ABC):
    """Abstract base class for all GPS track parsers."""

    @abstractmethod
    def parse(self, file_path: Union[str, Path]) -> List[GPSPoint]:
        """Parse track file and return timestamp-sorted list of GPSPoint objects."""
        pass


class GPXGPSParser(BaseGPSParser):
    """
    Robust GPX 1.0/1.1 Parser using standard library xml.etree.ElementTree.
    Handles track points (<trkpt>) and waypoints (<wpt>).
    """

    def parse(self, file_path: Union[str, Path]) -> List[GPSPoint]:
        path = Path(file_path)
        if not path.is_file():
            raise FileNotFoundError(f"GPX file not found: {path}")

        try:
            tree = ET.parse(str(path))
            root = tree.getroot()
        except ET.ParseError as e:
            raise ValueError(f"Failed to parse GPX XML: {e}") from e

        # Extract namespace if present (e.g., '{http://www.topografix.com/GPX/1/1}')
        ns = ""
        if root.tag.startswith("{"):
            ns = root.tag.split("}")[0] + "}"

        points: List[GPSPoint] = []

        # Find all trackpoints (<trkpt>) or waypoints (<wpt>)
        candidate_tags = [f".//{ns}trkpt", f".//{ns}wpt"]
        pt_elements = []
        for tag in candidate_tags:
            pt_elements.extend(root.findall(tag))

        if not pt_elements:
            # Fallback search regardless of namespace
            for elem in root.iter():
                if elem.tag.endswith("trkpt") or elem.tag.endswith("wpt"):
                    pt_elements.append(elem)

        for elem in pt_elements:
            try:
                lat_str = elem.attrib.get("lat")
                lon_str = elem.attrib.get("lon")
                if lat_str is None or lon_str is None:
                    continue

                lat = float(lat_str)
                lon = float(lon_str)

                # Time
                time_elem = elem.find(f"{ns}time") if ns else elem.find("time")
                if time_elem is None or not time_elem.text:
                    # Fallback tag lookup
                    for child in elem:
                        if child.tag.endswith("time") and child.text:
                            time_elem = child
                            break

                if time_elem is None or not time_elem.text:
                    continue  # A trackpoint without timestamp cannot be synchronized

                timestamp = parse_iso_or_epoch_timestamp(time_elem.text)

                # Optional fields
                ele = None
                speed = None
                heading = None
                hdop = None

                for child in elem:
                    tag_name = child.tag.split("}")[-1] if "}" in child.tag else child.tag
                    text_val = child.text.strip() if child.text else None
                    if not text_val:
                        continue
                    try:
                        if tag_name == "ele":
                            ele = float(text_val)
                        elif tag_name in ("speed", "speed_mps"):
                            speed = float(text_val)
                        elif tag_name in ("course", "heading"):
                            heading = float(text_val)
                        elif tag_name == "hdop":
                            hdop = float(text_val)
                    except ValueError:
                        pass

                points.append(
                    GPSPoint(
                        timestamp=timestamp,
                        latitude=lat,
                        longitude=lon,
                        altitude_m=ele,
                        speed_mps=speed,
                        heading_deg=heading,
                        hdop=hdop,
                    )
                )
            except (ValueError, TypeError) as ex:
                logger.warning("Skipping malformed GPX trackpoint: %s", ex)
                continue

        # Sort strictly by timestamp
        points.sort(key=lambda p: p.timestamp)
        logger.info("Successfully parsed %d GPS points from GPX: %s", len(points), path.name)
        return points


class CSVGPSParser(BaseGPSParser):
    """
    Flexible CSV GPS Parser with auto-detecting column mappings.
    """

    DEFAULT_COLUMN_MAPPINGS: Dict[str, List[str]] = {
        "timestamp": ["timestamp", "time", "datetime", "utc_time", "date_time", "ts"],
        "latitude": ["latitude", "lat", "lat_deg", "y"],
        "longitude": ["longitude", "lon", "lng", "long", "x"],
        "altitude_m": ["altitude", "altitude_m", "alt", "ele", "elevation", "height"],
        "speed_mps": ["speed", "speed_mps", "spd", "speed_m_s"],
        "speed_kmh": ["speed_kmh", "speed_km_h", "spd_kmh"],
        "heading_deg": ["heading", "heading_deg", "course", "bearing", "direction"],
        "hdop": ["hdop", "accuracy", "dop"],
    }

    def __init__(self, custom_mapping: Optional[Dict[str, str]] = None, default_tz: timezone = timezone.utc):
        self.custom_mapping = custom_mapping or {}
        self.default_tz = default_tz

    def _resolve_column(self, headers: List[str], field_name: str) -> Optional[str]:
        # Check custom mapping first
        if field_name in self.custom_mapping:
            target = self.custom_mapping[field_name].lower()
            for h in headers:
                if h.strip().lower() == target:
                    return h
            return None

        # Check default candidate names
        candidates = self.DEFAULT_COLUMN_MAPPINGS.get(field_name, [field_name])
        lower_headers = {h.strip().lower(): h for h in headers}
        for cand in candidates:
            if cand in lower_headers:
                return lower_headers[cand]
        return None

    def parse(self, file_path: Union[str, Path]) -> List[GPSPoint]:
        path = Path(file_path)
        if not path.is_file():
            raise FileNotFoundError(f"CSV file not found: {path}")

        points: List[GPSPoint] = []
        with open(path, "r", encoding="utf-8-sig") as f:
            # Filter out comment lines and blank lines before DictReader
            lines = [line for line in f if line.strip() and not line.strip().startswith("#")]
            if not lines:
                raise ValueError(f"CSV file is empty or contains only comments: {path}")

            reader = csv.DictReader(lines)
            if not reader.fieldnames:
                raise ValueError(f"CSV file has no headers: {path}")

            headers = list(reader.fieldnames)
            ts_col = self._resolve_column(headers, "timestamp")
            lat_col = self._resolve_column(headers, "latitude")
            lon_col = self._resolve_column(headers, "longitude")

            if not ts_col or not lat_col or not lon_col:
                raise ValueError(
                    f"CSV missing essential GPS headers (timestamp, latitude, longitude). Found: {headers}"
                )

            alt_col = self._resolve_column(headers, "altitude_m")
            speed_mps_col = self._resolve_column(headers, "speed_mps")
            speed_kmh_col = self._resolve_column(headers, "speed_kmh")
            heading_col = self._resolve_column(headers, "heading_deg")
            hdop_col = self._resolve_column(headers, "hdop")

            for line_no, row in enumerate(reader, start=2):
                try:
                    ts_raw = row[ts_col]
                    lat_raw = row[lat_col]
                    lon_raw = row[lon_col]
                    if not ts_raw or not lat_raw or not lon_raw:
                        continue

                    timestamp = parse_iso_or_epoch_timestamp(ts_raw, default_tz=self.default_tz)
                    lat = float(lat_raw)
                    lon = float(lon_raw)

                    alt = float(row[alt_col]) if alt_col and row.get(alt_col) else None
                    
                    # Speed conversion if km/h
                    speed = None
                    if speed_mps_col and row.get(speed_mps_col):
                        speed = float(row[speed_mps_col])
                    elif speed_kmh_col and row.get(speed_kmh_col):
                        speed = float(row[speed_kmh_col]) / 3.6

                    heading = float(row[heading_col]) if heading_col and row.get(heading_col) else None
                    hdop = float(row[hdop_col]) if hdop_col and row.get(hdop_col) else None

                    points.append(
                        GPSPoint(
                            timestamp=timestamp,
                            latitude=lat,
                            longitude=lon,
                            altitude_m=alt,
                            speed_mps=speed,
                            heading_deg=heading,
                            hdop=hdop,
                        )
                    )
                except (ValueError, TypeError) as ex:
                    logger.warning("Skipping malformed CSV row %d: %s", line_no, ex)
                    continue

        points.sort(key=lambda p: p.timestamp)
        logger.info("Successfully parsed %d GPS points from CSV: %s", len(points), path.name)
        return points


def load_gps_track(file_path: Union[str, Path]) -> List[GPSPoint]:
    """
    Factory function: auto-detects parser by file extension (.gpx or .csv).
    """
    path = Path(file_path)
    suffix = path.suffix.lower()
    if suffix == ".gpx":
        return GPXGPSParser().parse(path)
    elif suffix in (".csv", ".txt"):
        return CSVGPSParser().parse(path)
    else:
        raise ValueError(f"Unsupported GPS file format '{suffix}'. Supported: .gpx, .csv")
