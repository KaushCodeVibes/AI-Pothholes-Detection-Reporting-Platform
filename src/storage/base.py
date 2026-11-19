"""
Abstract Object Storage Interface
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import BinaryIO, Optional, Dict, Any, Union


@dataclass
class ObjectMetadata:
    """Standardized metadata for a stored object."""
    key: str
    size_bytes: int
    content_type: str
    last_modified: Optional[datetime] = None
    etag: Optional[str] = None
    custom_metadata: Dict[str, str] = field(default_factory=dict)


class BaseObjectStorage(ABC):
    """Abstract base class for object storage backends (Local filesystem, MinIO, S3)."""

    @abstractmethod
    def put_object(
        self,
        key: str,
        data: Union[bytes, BinaryIO],
        content_type: str = "application/octet-stream",
        metadata: Optional[Dict[str, str]] = None,
    ) -> str:
        """
        Store an object at the specified key.
        
        Args:
            key: Unique object path/key (e.g. 'videos/vid_123/sample.mp4')
            data: Raw bytes or readable binary stream
            content_type: MIME type of the object
            metadata: Optional key-value metadata dictionary
            
        Returns:
            The stored object key or identifier.
        """
        pass

    @abstractmethod
    def get_object(self, key: str) -> bytes:
        """
        Retrieve object contents as bytes.
        
        Args:
            key: Unique object key
            
        Returns:
            Bytes of the object content.
        """
        pass

    @abstractmethod
    def get_object_stream(self, key: str) -> BinaryIO:
        """
        Retrieve object as a readable binary stream.
        
        Args:
            key: Unique object key
            
        Returns:
            BinaryIO stream.
        """
        pass

    @abstractmethod
    def exists(self, key: str) -> bool:
        """
        Check if an object exists at the specified key.
        """
        pass

    @abstractmethod
    def delete_object(self, key: str) -> bool:
        """
        Delete an object at the specified key.
        
        Returns:
            True if object was deleted or did not exist, False on failure.
        """
        pass

    @abstractmethod
    def get_metadata(self, key: str) -> Optional[ObjectMetadata]:
        """
        Retrieve metadata for an object without loading its entire body.
        """
        pass

    @abstractmethod
    def get_local_path(self, key: str) -> Optional[Path]:
        """
        Return direct filesystem path if the backend is local, or None if remote.
        Useful for OpenCV VideoCapture and local inspection without extra copying.
        """
        pass

    @abstractmethod
    def is_accessible(self) -> bool:
        """
        Check whether the storage backend is reachable and operating normally.
        """
        pass
