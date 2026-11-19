"""
S3-Compatible Object Storage Implementation (AWS S3 & MinIO)
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
from datetime import datetime, timezone
import io
import logging
from pathlib import Path
from typing import BinaryIO, Optional, Dict, Any, Union

from .base import BaseObjectStorage, ObjectMetadata

logger = logging.getLogger(__name__)


class S3CompatibleStorage(BaseObjectStorage):
    """
    S3-compatible object storage adapter suitable for AWS S3 and self-hosted MinIO.
    Configured purely via constructor parameters and environment variables.
    """

    def __init__(
        self,
        bucket_name: str,
        endpoint_url: Optional[str] = None,
        aws_access_key_id: Optional[str] = None,
        aws_secret_access_key: Optional[str] = None,
        region_name: str = "us-east-1",
    ):
        try:
            import boto3
            from botocore.config import Config
        except ImportError:
            raise ImportError(
                "boto3 is required for S3CompatibleStorage. Install it via 'pip install boto3'."
            )

        self.bucket_name = bucket_name
        self.endpoint_url = endpoint_url
        self.region_name = region_name

        client_kwargs: Dict[str, Any] = {
            "service_name": "s3",
            "region_name": region_name,
            "config": Config(signature_version="s3v4"),
        }
        if endpoint_url:
            client_kwargs["endpoint_url"] = endpoint_url
        if aws_access_key_id and aws_secret_access_key:
            client_kwargs["aws_access_key_id"] = aws_access_key_id
            client_kwargs["aws_secret_access_key"] = aws_secret_access_key

        self.s3_client = boto3.client(**client_kwargs)

    def put_object(
        self,
        key: str,
        data: Union[bytes, BinaryIO],
        content_type: str = "application/octet-stream",
        metadata: Optional[Dict[str, str]] = None,
    ) -> str:
        clean_key = key.lstrip("/ ")
        extra_args: Dict[str, Any] = {"ContentType": content_type}
        if metadata:
            extra_args["Metadata"] = metadata

        if isinstance(data, bytes):
            stream = io.BytesIO(data)
        else:
            stream = data

        self.s3_client.upload_fileobj(
            Fileobj=stream,
            Bucket=self.bucket_name,
            Key=clean_key,
            ExtraArgs=extra_args,
        )
        logger.debug(f"Uploaded S3 object: s3://{self.bucket_name}/{clean_key}")
        return clean_key

    def get_object(self, key: str) -> bytes:
        clean_key = key.lstrip("/ ")
        from botocore.exceptions import ClientError
        try:
            resp = self.s3_client.get_object(Bucket=self.bucket_name, Key=clean_key)
            return resp["Body"].read()
        except ClientError as e:
            if e.response["Error"]["Code"] in ("NoSuchKey", "404"):
                raise FileNotFoundError(f"S3 object not found: s3://{self.bucket_name}/{clean_key}")
            raise

    def get_object_stream(self, key: str) -> BinaryIO:
        clean_key = key.lstrip("/ ")
        from botocore.exceptions import ClientError
        try:
            resp = self.s3_client.get_object(Bucket=self.bucket_name, Key=clean_key)
            return resp["Body"]
        except ClientError as e:
            if e.response["Error"]["Code"] in ("NoSuchKey", "404"):
                raise FileNotFoundError(f"S3 object not found: s3://{self.bucket_name}/{clean_key}")
            raise

    def exists(self, key: str) -> bool:
        clean_key = key.lstrip("/ ")
        from botocore.exceptions import ClientError
        try:
            self.s3_client.head_object(Bucket=self.bucket_name, Key=clean_key)
            return True
        except ClientError:
            return False

    def delete_object(self, key: str) -> bool:
        clean_key = key.lstrip("/ ")
        try:
            self.s3_client.delete_object(Bucket=self.bucket_name, Key=clean_key)
            return True
        except Exception as e:
            logger.warning(f"Failed to delete S3 object s3://{self.bucket_name}/{clean_key}: {e}")
            return False

    def get_metadata(self, key: str) -> Optional[ObjectMetadata]:
        clean_key = key.lstrip("/ ")
        from botocore.exceptions import ClientError
        try:
            resp = self.s3_client.head_object(Bucket=self.bucket_name, Key=clean_key)
            return ObjectMetadata(
                key=clean_key,
                size_bytes=resp.get("ContentLength", 0),
                content_type=resp.get("ContentType", "application/octet-stream"),
                last_modified=resp.get("LastModified"),
                etag=resp.get("ETag"),
                custom_metadata=resp.get("Metadata", {}),
            )
        except ClientError:
            return None

    def get_local_path(self, key: str) -> Optional[Path]:
        # S3 storage is remote; no direct local filesystem path
        return None

    def is_accessible(self) -> bool:
        try:
            self.s3_client.head_bucket(Bucket=self.bucket_name)
            return True
        except Exception:
            return False
