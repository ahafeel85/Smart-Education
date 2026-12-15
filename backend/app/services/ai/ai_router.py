"""AI Router orchestrating NVIDIA NIM (Primary) -> Google Gemini (Backup)."""

from functools import lru_cache
from typing import Any, Dict, List, Optional

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.services.ai.base_provider import AIRequest, AIResponse, BaseAIProvider
from app.services.ai.fallback_manager import FallbackManager
from app.services.ai.gemini_provider import GeminiBackupProvider
from app.services.ai.nvidia_provider import NvidiaNIMProvider


class AIRouter:
    """Single entry point for dual-provider AI routing and admin telemetry."""

    def __init__(
        self,
        primary: BaseAIProvider,
        backup: BaseAIProvider,
        timeout_seconds: float = 25.0,
        max_retries: int = 1,
        retry_backoff_seconds: float = 0.5,
        breaker_threshold: int = 3,
        breaker_cooldown_seconds: float = 60.0,
    ) -> None:
        self.primary = primary
        self.backup = backup
        self.fallback = FallbackManager(
            primary=primary,
            backup=backup,
            timeout_seconds=timeout_seconds,
            max_retries=max_retries,
            retry_backoff_seconds=retry_backoff_seconds,
            breaker_threshold=breaker_threshold,
            breaker_cooldown_seconds=breaker_cooldown_seconds,
        )

    def chat(
        self,
        prompt: str,
        system_instruction: str = "",
        history: Optional[List[Dict[str, str]]] = None,
        temperature: float = 0.5,
        dedupe_key: Optional[str] = None,
    ) -> AIResponse:
        req = AIRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            history=history or [],
            temperature=temperature,
        )
        return self.fallback.execute(req, dedupe_key=dedupe_key)

    def get_monitoring_snapshot(self) -> Dict[str, Any]:
        return self.fallback.get_metrics()

    def update_config(
        self,
        nvidia_model: Optional[str] = None,
        gemini_model: Optional[str] = None,
        timeout_seconds: Optional[float] = None,
        max_retries: Optional[int] = None,
        reset_circuit_breakers: bool = False,
    ) -> Dict[str, Any]:
        """Admin-only safe runtime update (never exposes or returns API keys)."""
        if nvidia_model and hasattr(self.primary, "set_model"):
            self.primary.set_model(nvidia_model)
        if gemini_model and hasattr(self.backup, "set_model"):
            self.backup.set_model(gemini_model)
        if timeout_seconds is not None:
            self.fallback.timeout_seconds = max(3.0, min(120.0, float(timeout_seconds)))
        if max_retries is not None:
            self.fallback.max_retries = max(0, min(5, int(max_retries)))
        if reset_circuit_breakers:
            for cb in self.fallback.breakers.values():
                cb.reset()
        return self.get_monitoring_snapshot()


@lru_cache
def _singleton_router(
    nvidia_api_key: str,
    nvidia_base_url: str,
    nvidia_model: str,
    gemini_api_key: str,
    gemini_model: str,
    timeout_seconds: float,
    max_retries: int,
    retry_backoff_seconds: float,
    breaker_threshold: int,
    breaker_cooldown_seconds: float,
) -> AIRouter:
    settings = Settings(
        NVIDIA_API_KEY=nvidia_api_key,
        NVIDIA_BASE_URL=nvidia_base_url,
        NVIDIA_MODEL=nvidia_model,
        GEMINI_API_KEY=gemini_api_key,
        GEMINI_MODEL=gemini_model,
    )
    return AIRouter(
        primary=NvidiaNIMProvider(settings),
        backup=GeminiBackupProvider(settings),
        timeout_seconds=timeout_seconds,
        max_retries=max_retries,
        retry_backoff_seconds=retry_backoff_seconds,
        breaker_threshold=breaker_threshold,
        breaker_cooldown_seconds=breaker_cooldown_seconds,
    )


def get_ai_router(settings: Settings = Depends(get_settings)) -> AIRouter:
    return _singleton_router(
        nvidia_api_key=settings.nvidia_api_key,
        nvidia_base_url=settings.nvidia_base_url,
        nvidia_model=settings.nvidia_model,
        gemini_api_key=settings.gemini_api_key,
        gemini_model=settings.gemini_model,
        timeout_seconds=settings.ai_request_timeout_seconds,
        max_retries=settings.ai_max_retries,
        retry_backoff_seconds=settings.ai_retry_backoff_seconds,
        breaker_threshold=settings.ai_circuit_breaker_threshold,
        breaker_cooldown_seconds=settings.ai_circuit_breaker_cooldown_seconds,
    )
