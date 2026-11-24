"""
Database Configuration & Session Management
AI Pothole Detection & Government Escalation Platform — Phase 5
"""
import os
from contextlib import contextmanager
from pathlib import Path
from typing import Generator, Optional
from sqlalchemy import create_engine, Engine
from sqlalchemy.orm import sessionmaker, Session

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent


def load_env_file(env_path: Optional[Path] = None):
    """Simple parser to load .env variables into os.environ if not already set."""
    path = env_path or (PROJECT_ROOT / ".env")
    if not path.is_file():
        return
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip("'\"")
                if key not in os.environ:
                    os.environ[key] = val
    except Exception:
        pass


# Load .env if present
load_env_file()

DEFAULT_POSTGRES_URL = (
    "postgresql+psycopg://pothole_user:pothole_secure_password@localhost:5432/pothole_db"
)


def get_database_url(test: bool = False) -> str:
    """Retrieve database URL from environment or return sensible defaults."""
    if test:
        return os.environ.get("TEST_DATABASE_URL", "sqlite:///:memory:")
    return os.environ.get("DATABASE_URL", DEFAULT_POSTGRES_URL)


def create_db_engine(url: Optional[str] = None, echo: bool = False) -> Engine:
    """Create SQLAlchemy engine with appropriate connection pool settings."""
    db_url = url or get_database_url()
    
    # SQLite in-memory and file specific settings
    if db_url.startswith("sqlite"):
        engine = create_engine(
            db_url,
            echo=echo,
            connect_args={"check_same_thread": False},
        )
    else:
        # PostgreSQL / PostGIS connection pool
        engine = create_engine(
            db_url,
            echo=echo,
            pool_size=10,
            max_overflow=20,
            pool_pre_ping=True,
        )
    return engine


_override_session_factory: Optional[sessionmaker[Session]] = None


def set_override_session_factory(factory: Optional[sessionmaker[Session]]) -> None:
    """Set global session factory override for test suites or embedded execution."""
    global _override_session_factory
    _override_session_factory = factory


def get_session_factory(engine: Optional[Engine] = None) -> sessionmaker[Session]:
    """Return a thread-safe Session factory bound to engine."""
    global _override_session_factory
    if _override_session_factory is not None and engine is None:
        return _override_session_factory
    eng = engine or create_db_engine()
    return sessionmaker(bind=eng, autoflush=False, autocommit=False, expire_on_commit=False)


@contextmanager
def get_db_session(session_factory: Optional[sessionmaker[Session]] = None) -> Generator[Session, None, None]:
    """
    Context manager providing a transactional database session with auto-rollback on error.
    """
    factory = session_factory or get_session_factory()
    session = factory()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def init_database(engine: Optional[Engine] = None) -> None:
    """Ensure all tables exist, required columns are migrated, and the designated senior operator is registered."""
    from .models import Base, Operator
    eng = engine or create_db_engine()
    Base.metadata.create_all(bind=eng)

    # Auto-migrate SQLite schema evolution columns if missing
    try:
        with eng.connect() as conn:
            raw_conn = getattr(conn, "connection", None)
            if raw_conn:
                cursor = raw_conn.cursor()
                cursor.execute("PRAGMA table_info(videos)")
                cols = [row[1] for row in cursor.fetchall()]
                if cols and "annotated_video_path" not in cols:
                    cursor.execute("ALTER TABLE videos ADD COLUMN annotated_video_path VARCHAR(1024)")
                    raw_conn.commit()
    except Exception:
        pass

    # Ensure designated Senior Operator is registered safely without duplicates
    factory = get_session_factory(eng)
    with factory() as session:
        try:
            senior_email = "kaustubh.suprabandh_btech24@gsv.ac.in"
            existing_senior = session.query(Operator).filter(
                (Operator.email == senior_email) | (Operator.is_senior == True)
            ).first()

            if not existing_senior:
                senior_op = Operator(
                    operator_id="OP_SENIOR_GSV_01",
                    name="Kaustubh S Sandeep",
                    email=senior_email,
                    phone="+91 9045675859",
                    designation="Senior Operator",
                    role="SENIOR_OPERATOR",
                    is_active=True,
                    is_senior=True,
                    department="Municipal Grievance Escalations",
                    jurisdiction="PUNE_MUNICIPAL_CORP",
                    assigned_locations_json="[]",
                )
                session.add(senior_op)
                session.commit()
            else:
                existing_senior.is_senior = True
                existing_senior.role = "SENIOR_OPERATOR"
                session.commit()
        except Exception:
            session.rollback()
