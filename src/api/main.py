"""
FastAPI Main Application Entry Point
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

from src.database.config import init_database
from src.api.config import settings
from src.api.exceptions import (
    APIException,
    api_exception_handler,
    http_exception_handler,
    validation_exception_handler,
    unhandled_exception_handler,
)
from src.api.routers import (
    health_router,
    videos_router,
    frames_router,
    detections_router,
    tracks_router,
    observations_router,
    duplicates_router,
    jobs_router,
    complaints_router,
    escalations_router,
    locations_router,
    operators_router,
    database_router,
)

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("src.api")


def create_app() -> FastAPI:
    """
    Application factory constructing configured FastAPI instance.
    """
    try:
        init_database()
    except Exception as e:
        logger.warning(f"Database initialization warning: {e}")

    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.API_VERSION,
        description=(
            "AI Pothole Detection & Government Escalation Platform — Core REST API.\n\n"
            "Connects dashcam video ingestion, multi-object tracking, defect observations, "
            "and candidate geospatial deduplication with relational and object storage.\n\n"
            "**Governance Disclaimer**: Vehicle GPS coordinates represent vehicle receiver locations, "
            "not exact physical defect coordinates. Candidate duplicate groups represent spatial proximity clusters."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # CORS Middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register Exception Handlers
    app.add_exception_handler(APIException, api_exception_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(Exception, unhandled_exception_handler)

    # Mount Health Routes (Root level /health/live, /health/ready, /health/model)
    app.include_router(health_router)

    # Mount Versioned API Routes (/api/v1/...)
    api_v1_prefix = settings.API_V1_STR
    app.include_router(health_router, prefix=api_v1_prefix)
    app.include_router(videos_router, prefix=api_v1_prefix)
    app.include_router(frames_router, prefix=api_v1_prefix)
    app.include_router(detections_router, prefix=api_v1_prefix)
    app.include_router(tracks_router, prefix=api_v1_prefix)
    app.include_router(observations_router, prefix=api_v1_prefix)
    app.include_router(duplicates_router, prefix=api_v1_prefix)
    app.include_router(jobs_router, prefix=api_v1_prefix)
    app.include_router(complaints_router, prefix=api_v1_prefix)
    app.include_router(escalations_router, prefix=api_v1_prefix)
    app.include_router(locations_router, prefix=api_v1_prefix)
    app.include_router(operators_router, prefix=api_v1_prefix)
    app.include_router(database_router, prefix=api_v1_prefix)

    logger.info("FastAPI application initialized successfully.")
    return app


app = create_app()
