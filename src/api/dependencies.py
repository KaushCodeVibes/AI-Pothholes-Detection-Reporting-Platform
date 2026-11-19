"""
FastAPI Dependency Injection Providers
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from typing import Generator, Tuple
from fastapi import Depends, Query
from sqlalchemy.orm import Session

from src.database.config import get_session_factory
from src.database.repository import PotholeRepository
from src.storage.base import BaseObjectStorage
from src.storage.factory import get_storage
from .config import settings

_session_factory = None
_storage_instance = None


def get_db() -> Generator[Session, None, None]:
    """Yield a transactional database session per request."""
    global _session_factory
    if _session_factory is None:
        _session_factory = get_session_factory()
    session = _session_factory()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def get_repository(session: Session = Depends(get_db)) -> PotholeRepository:
    """Provide repository instance bound to the request's database session."""
    return PotholeRepository(session)


def get_storage_service() -> BaseObjectStorage:
    """Provide singleton storage service instance configured via environment."""
    global _storage_instance
    if _storage_instance is None:
        _storage_instance = get_storage(
            backend=settings.STORAGE_BACKEND,
            local_root=settings.STORAGE_LOCAL_ROOT,
        )
    return _storage_instance


def pagination_params(
    limit: int = Query(50, ge=1, le=500, description="Maximum items per page"),
    offset: int = Query(0, ge=0, description="Offset starting index"),
) -> Tuple[int, int]:
    """Extract validated pagination query parameters."""
    return limit, offset
