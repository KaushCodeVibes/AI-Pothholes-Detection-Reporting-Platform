"""
Unit Tests for Object Storage Adapters
AI Pothole Detection & Government Escalation Platform — Phase 6
"""
import io
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import MagicMock, patch

from src.storage.base import BaseObjectStorage, ObjectMetadata
from src.storage.local import LocalFilesystemStorage, StorageSecurityError
from src.storage.s3 import S3CompatibleStorage
from src.storage.factory import get_storage


class TestLocalStorage(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()
        self.storage = LocalFilesystemStorage(root_dir=self.temp_dir)

    def tearDown(self):
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_put_and_get_bytes(self):
        key = "test/sample.txt"
        data = b"Hello, Pothole Detection Object Storage!"
        stored_key = self.storage.put_object(key, data, content_type="text/plain")
        self.assertEqual(stored_key, key)
        self.assertTrue(self.storage.exists(key))

        retrieved = self.storage.get_object(key)
        self.assertEqual(retrieved, data)

    def test_put_and_get_stream(self):
        key = "videos/stream_test.mp4"
        data = b"Streamed video chunk bytes content"
        stream = io.BytesIO(data)

        self.storage.put_object(key, stream, content_type="video/mp4")
        self.assertTrue(self.storage.exists(key))

        read_stream = self.storage.get_object_stream(key)
        self.assertEqual(read_stream.read(), data)
        read_stream.close()

    def test_delete_object(self):
        key = "delete/me.bin"
        self.storage.put_object(key, b"to be deleted")
        self.assertTrue(self.storage.exists(key))

        deleted = self.storage.delete_object(key)
        self.assertTrue(deleted)
        self.assertFalse(self.storage.exists(key))

        # Deleting nonexistent object should return True safely
        self.assertTrue(self.storage.delete_object("nonexistent.bin"))

    def test_get_metadata(self):
        key = "meta/test.mp4"
        data = b"1234567890"
        self.storage.put_object(key, data)

        meta = self.storage.get_metadata(key)
        self.assertIsNotNone(meta)
        self.assertEqual(meta.size_bytes, len(data))
        self.assertEqual(meta.key, key)
        self.assertIn("video", meta.content_type)

        self.assertIsNone(self.storage.get_metadata("missing.key"))

    def test_path_traversal_protection(self):
        unsafe_keys = [
            "../secret.txt",
            "foo/../../etc/passwd",
            "videos/../../../autoexec.bat",
            "/absolute/root/file.mp4",
        ]
        for key in unsafe_keys:
            with self.subTest(key=key):
                # Put or resolve should raise StorageSecurityError
                with self.assertRaises((StorageSecurityError, ValueError)):
                    self.storage.put_object(key, b"malicious content")

    def test_is_accessible(self):
        self.assertTrue(self.storage.is_accessible())

    def test_get_local_path(self):
        key = "local_path_test.dat"
        self.storage.put_object(key, b"path check")
        path = self.storage.get_local_path(key)
        self.assertIsNotNone(path)
        self.assertTrue(path.is_file())


class TestS3Storage(unittest.TestCase):

    @patch("boto3.client")
    def test_s3_adapter_operations(self, mock_boto):
        mock_client = MagicMock()
        mock_boto.return_value = mock_client

        storage = S3CompatibleStorage(
            bucket_name="test-bucket",
            endpoint_url="http://localhost:9000",
            aws_access_key_id="test_key",
            aws_secret_access_key="test_secret",
        )

        # 1. Put object
        key = "videos/sample.mp4"
        data = b"s3 binary data"
        res = storage.put_object(key, data, content_type="video/mp4")
        self.assertEqual(res, key)
        mock_client.upload_fileobj.assert_called_once()

        # 2. Get object
        mock_body = MagicMock()
        mock_body.read.return_value = data
        mock_client.get_object.return_value = {"Body": mock_body}

        retrieved = storage.get_object(key)
        self.assertEqual(retrieved, data)

        # 3. Exists
        mock_client.head_object.return_value = {"ContentLength": len(data)}
        self.assertTrue(storage.exists(key))

        # 4. Delete
        self.assertTrue(storage.delete_object(key))
        mock_client.delete_object.assert_called_once_with(Bucket="test-bucket", Key=key)

        # 5. Local path should be None
        self.assertIsNone(storage.get_local_path(key))

        # 6. Accessibility
        mock_client.head_bucket.return_value = {}
        self.assertTrue(storage.is_accessible())


class TestStorageFactory(unittest.TestCase):

    def test_factory_local(self):
        temp_dir = tempfile.mkdtemp()
        try:
            storage = get_storage(backend="local", local_root=Path(temp_dir))
            self.assertIsInstance(storage, LocalFilesystemStorage)
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    @patch("boto3.client")
    def test_factory_s3(self, mock_boto):
        mock_boto.return_value = MagicMock()
        storage = get_storage(backend="s3", s3_bucket="my-bucket")
        self.assertIsInstance(storage, S3CompatibleStorage)


if __name__ == "__main__":
    unittest.main()
