"""Application configuration loaded safely from environment variables."""

from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "EduMind AI+ API"
    app_version: str = "1.0.0"
    app_env: str = Field(default="development", alias="APP_ENV")
    app_debug: bool = Field(default=True, alias="APP_DEBUG")
    api_v1_prefix: str = Field(default="/api/v1", alias="API_V1_PREFIX")

    # Supabase (modern Publishable / Secret keys with legacy anon / service_role fallback)
    supabase_url: str = Field(default="", alias="SUPABASE_URL")
    supabase_publishable_key: str = Field(default="", alias="SUPABASE_PUBLISHABLE_KEY")
    supabase_secret_key: str = Field(default="", alias="SUPABASE_SECRET_KEY")
    supabase_anon_key: str = Field(default="", alias="SUPABASE_ANON_KEY")
    supabase_service_role_key: str = Field(default="", alias="SUPABASE_SERVICE_ROLE_KEY")
    # Optional: only needed for legacy HS256 JWTs; modern Supabase uses JWKS (ES256/RS256)
    supabase_jwt_secret: str = Field(default="", alias="SUPABASE_JWT_SECRET")
    supabase_storage_bucket: str = Field(
        default="exam-submissions", alias="SUPABASE_STORAGE_BUCKET"
    )

    # Primary AI: NVIDIA NIM (OpenAI-compatible endpoint)
    nvidia_api_key: str = Field(default="", alias="NVIDIA_API_KEY")
    nvidia_base_url: str = Field(
        default="https://integrate.api.nvidia.com/v1", alias="NVIDIA_BASE_URL"
    )
    nvidia_model: str = Field(
        default="meta/llama-3.3-70b-instruct", alias="NVIDIA_MODEL"
    )

    # Backup AI: Google Gemini API
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-3.5-flash-lite", alias="GEMINI_MODEL")

    # AI Failover & Resilience Controls
    ai_request_timeout_seconds: float = Field(
        default=25.0, alias="AI_REQUEST_TIMEOUT_SECONDS"
    )
    ai_max_retries: int = Field(default=1, alias="AI_MAX_RETRIES")
    ai_retry_backoff_seconds: float = Field(
        default=0.5, alias="AI_RETRY_BACKOFF_SECONDS"
    )
    ai_circuit_breaker_threshold: int = Field(
        default=3, alias="AI_CIRCUIT_BREAKER_THRESHOLD"
    )
    ai_circuit_breaker_cooldown_seconds: float = Field(
        default=60.0, alias="AI_CIRCUIT_BREAKER_COOLDOWN_SECONDS"
    )

    # Frontend / CORS
    frontend_url: str = Field(default="http://localhost:5173", alias="FRONTEND_URL")

    # Limits & OCR
    max_upload_size_mb: int = Field(default=10, alias="MAX_UPLOAD_SIZE_MB")
    rate_limit_requests_per_minute: int = Field(
        default=60, alias="RATE_LIMIT_REQUESTS_PER_MINUTE"
    )
    tesseract_cmd: str = Field(default="", alias="TESSERACT_CMD")

    # Cloudflare Turnstile (optional in local dev; enforced when set)
    turnstile_secret_key: str = Field(default="", alias="TURNSTILE_SECRET_KEY")

    # Optional Cloudflare R2 Object Storage (S3-compatible)
    r2_account_id: str = Field(default="", alias="R2_ACCOUNT_ID")
    r2_access_key_id: str = Field(default="", alias="R2_ACCESS_KEY_ID")
    r2_secret_access_key: str = Field(default="", alias="R2_SECRET_ACCESS_KEY")
    r2_bucket_name: str = Field(default="", alias="R2_BUCKET_NAME")

    @property
    def cors_origins(self) -> List[str]:
        origins = [o.strip() for o in self.frontend_url.split(",") if o.strip()]
        if self.app_env != "production":
            for local in ("http://localhost:5173", "http://127.0.0.1:5173"):
                if local not in origins:
                    origins.append(local)
        return origins

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def effective_supabase_publishable_key(self) -> str:
        return self.supabase_publishable_key or self.supabase_anon_key

    @property
    def effective_supabase_secret_key(self) -> str:
        return self.supabase_secret_key or self.supabase_service_role_key

    @property
    def is_supabase_configured(self) -> bool:
        return bool(
            self.supabase_url
            and (self.effective_supabase_secret_key or self.effective_supabase_publishable_key)
        )

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
