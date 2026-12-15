"""Optional Cloudflare R2 S3-compatible object storage adapter.

Supabase Storage remains the default storage provider until R2 credentials are
configured in environment variables (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID,
R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).
"""

from typing import Optional

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import EduMindException


class R2StorageService:
    """Private Cloudflare R2 storage helper using S3-compatible endpoint."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    @property
    def is_configured(self) -> bool:
        return bool(
            self.settings.r2_account_id
            and self.settings.r2_access_key_id
            and self.settings.r2_secret_access_key
            and self.settings.r2_bucket_name
        )

    @property
    def endpoint_url(self) -> str:
        return f"https://{self.settings.r2_account_id}.r2.cloudflarestorage.com"

    def _get_client(self):
        if not self.is_configured:
            raise EduMindException(
                "Cloudflare R2 credentials are not configured.",
                status_code=503,
                error_code="R2_NOT_CONFIGURED",
            )
        try:
            import boto3  # type: ignore[import-not-found]
        except ImportError as exc:
            raise EduMindException(
                "Install 'boto3' to enable Cloudflare R2 object storage.",
                status_code=503,
                error_code="R2_SDK_MISSING",
            ) from exc

        return boto3.client(
            "s3",
            endpoint_url=self.endpoint_url,
            aws_access_key_id=self.settings.r2_access_key_id,
            aws_secret_access_key=self.settings.r2_secret_access_key,
            region_name="auto",
        )

    def upload_object(self, key: str, raw_bytes: bytes, content_type: str) -> str:
        client = self._get_client()
        client.put_object(
            Bucket=self.settings.r2_bucket_name,
            Key=key,
            Body=raw_bytes,
            ContentType=content_type,
        )
        return f"r2://{self.settings.r2_bucket_name}/{key}"

    def generate_signed_download_url(self, key: str, expires_in: int = 300) -> str:
        client = self._get_client()
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self.settings.r2_bucket_name, "Key": key},
            ExpiresIn=expires_in,
        )

    def delete_object(self, key: str) -> None:
        client = self._get_client()
        client.delete_object(Bucket=self.settings.r2_bucket_name, Key=key)


def get_r2_storage_service(
    settings: Settings = Depends(get_settings),
) -> R2StorageService:
    return R2StorageService(settings)
