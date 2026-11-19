"""
Dialect-Aware Spatial Types for PostGIS & SQLite
AI Pothole Detection & Government Escalation Platform — Phase 5

Enables:
- Real PostGIS geometry(Point, 4326) with GiST indexes on PostgreSQL.
- Graceful string-based storage on SQLite for offline unit tests without SpatiaLite C binaries.
"""
from typing import Optional, Tuple
from sqlalchemy.types import TypeDecorator, String
from geoalchemy2 import Geometry


class SpatialPoint(TypeDecorator):
    """
    Dialect-aware point geometry type.
    - PostgreSQL: Compiles to native PostGIS `geometry(POINT, 4326)` with spatial index.
    - SQLite: Compiles to `VARCHAR(64)` storing 'POINT(lon lat)'.
    """
    impl = Geometry("POINT", srid=4326, spatial_index=True)
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect is None:
            return self.impl
        if dialect.name == "sqlite":
            return dialect.type_descriptor(String(64))
        return dialect.type_descriptor(self.impl)

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        # Support tuple (lat, lon) or (lon, lat) or string
        if isinstance(value, (tuple, list)) and len(value) >= 2:
            lat, lon = float(value[0]), float(value[1])
            # PostGIS standard is POINT(longitude latitude)
            wkt = f"SRID=4326;POINT({lon} {lat})"
            return wkt
        return str(value)

    def process_result_value(self, value, dialect):
        return value


def format_point_wkt(lat: Optional[float], lon: Optional[float]) -> Optional[str]:
    """Helper to format WKT point for PostGIS / SQLite storage."""
    if lat is None or lon is None:
        return None
    # Standard WKT is POINT(longitude latitude)
    return f"SRID=4326;POINT({lon:.7f} {lat:.7f})"
