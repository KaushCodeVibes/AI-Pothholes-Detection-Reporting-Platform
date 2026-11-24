"""
API Exception Definitions & Structured Handlers
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime, timezone
import logging
from typing import Optional, Any, Dict
from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)


class APIException(Exception):
    """Base exception for application-level API errors."""
    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code: str = "INTERNAL_ERROR"

    def __init__(self, message: str, details: Optional[Any] = None):
        super().__init__(message)
        self.message = message
        self.details = details


class NotFoundError(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    error_code = "NOT_FOUND"


class VideoNotFoundError(NotFoundError):
    error_code = "VIDEO_NOT_FOUND"


class FrameNotFoundError(NotFoundError):
    error_code = "FRAME_NOT_FOUND"


class DetectionNotFoundError(NotFoundError):
    error_code = "DETECTION_NOT_FOUND"


class TrackNotFoundError(NotFoundError):
    error_code = "TRACK_NOT_FOUND"


class ObservationNotFoundError(NotFoundError):
    error_code = "OBSERVATION_NOT_FOUND"


class DuplicateGroupNotFoundError(NotFoundError):
    error_code = "DUPLICATE_GROUP_NOT_FOUND"


class PayloadTooLargeError(APIException):
    status_code = getattr(status, "HTTP_413_CONTENT_TOO_LARGE", 413)
    error_code = "PAYLOAD_TOO_LARGE"


class InvalidVideoFileError(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "INVALID_VIDEO_FILE"


class PathTraversalError(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "PATH_TRAVERSAL_DETECTED"


class ConflictError(APIException):
    status_code = status.HTTP_409_CONFLICT
    error_code = "RESOURCE_CONFLICT"


class BadRequestError(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "BAD_REQUEST"


class StorageError(APIException):
    status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code = "STORAGE_ERROR"


def create_error_response(
    status_code: int, error_code: str, message: str, details: Optional[Any] = None
) -> JSONResponse:
    content: Dict[str, Any] = {
        "error": error_code,
        "message": message,
        "status_code": status_code,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    if details is not None:
        content["details"] = details
    return JSONResponse(status_code=status_code, content=content)


async def api_exception_handler(request: Request, exc: APIException) -> JSONResponse:
    logger.warning(f"APIException on {request.url.path}: [{exc.error_code}] {exc.message}")
    return create_error_response(
        status_code=exc.status_code,
        error_code=exc.error_code,
        message=exc.message,
        details=exc.details,
    )


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    logger.warning(f"HTTPException on {request.url.path}: {exc.status_code} - {exc.detail}")
    error_code = "HTTP_ERROR"
    if exc.status_code == 404:
        error_code = "NOT_FOUND"
    elif exc.status_code == 400:
        error_code = "BAD_REQUEST"
    elif exc.status_code == 403:
        error_code = "FORBIDDEN"

    return create_error_response(
        status_code=exc.status_code,
        error_code=error_code,
        message=str(exc.detail),
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    logger.warning(f"Validation error on {request.url.path}: {exc.errors()}")
    # Clean errors to prevent leaking internal traces
    cleaned_errors = [
        {"loc": list(err.get("loc", [])), "msg": err.get("msg"), "type": err.get("type")}
        for err in exc.errors()
    ]
    return create_error_response(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        error_code="VALIDATION_ERROR",
        message="Request validation failed.",
        details=cleaned_errors,
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception(f"Unhandled exception on {request.url.path}: {exc}")
    return create_error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        error_code="INTERNAL_SERVER_ERROR",
        message="An unexpected server error occurred. Please contact system support.",
    )
