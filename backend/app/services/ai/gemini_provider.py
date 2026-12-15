"""Google Gemini Backup AI Provider implementing the common BaseAIProvider interface."""

import logging
import time
from typing import Any, Dict, List

import httpx

from app.core.config import Settings
from app.services.ai.base_provider import AIRequest, AIResponse, BaseAIProvider, ProviderError

logger = logging.getLogger("edumind.ai.gemini")

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


class GeminiBackupProvider(BaseAIProvider):
    """Secondary/backup AI provider backed by Google Gemini."""

    provider_name = "gemini"

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._model_override: str | None = None

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.gemini_api_key)

    @property
    def model_name(self) -> str:
        return self._model_override or self.settings.gemini_model

    def set_model(self, model: str) -> None:
        self._model_override = model.strip()

    def _classify_http_error(self, status_code: int) -> ProviderError:
        if status_code in {401, 403}:
            return ProviderError(
                provider=self.provider_name,
                error_type="auth_error",
                message="Google Gemini authentication failed.",
                status_code=status_code,
            )
        if status_code == 429:
            return ProviderError(
                provider=self.provider_name,
                error_type="rate_limit",
                message="Google Gemini rate limit reached.",
                status_code=status_code,
            )
        if status_code >= 500:
            return ProviderError(
                provider=self.provider_name,
                error_type="server_error",
                message=f"Google Gemini server error ({status_code}).",
                status_code=status_code,
            )
        return ProviderError(
            provider=self.provider_name,
            error_type="user_error",
            message=f"Google Gemini rejected request ({status_code}).",
            status_code=status_code,
        )

    def generate(self, request: AIRequest, timeout: float = 25.0) -> AIResponse:
        if not self.is_configured:
            raise ProviderError(
                provider=self.provider_name,
                error_type="not_configured",
                message="Google Gemini API key is not configured.",
                status_code=503,
            )

        url = f"{GEMINI_API_BASE}/{self.model_name}:generateContent"
        contents: List[Dict[str, Any]] = []
        for item in request.history:
            role = "model" if item.get("role") == "assistant" else "user"
            text = item.get("content", "")
            if text:
                contents.append({"role": role, "parts": [{"text": text}]})
        contents.append({"role": "user", "parts": [{"text": request.prompt}]})

        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": request.temperature,
                "maxOutputTokens": request.max_tokens,
            },
        }
        if request.system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": request.system_instruction}]}

        start = time.perf_counter()
        try:
            resp = httpx.post(
                url,
                params={"key": self.settings.gemini_api_key},
                json=payload,
                timeout=timeout,
            )
        except httpx.TimeoutException as exc:
            raise ProviderError(
                provider=self.provider_name,
                error_type="timeout",
                message="Google Gemini request timed out.",
                status_code=504,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderError(
                provider=self.provider_name,
                error_type="connection_error",
                message="Could not connect to Google Gemini API.",
                status_code=502,
            ) from exc

        latency_ms = round((time.perf_counter() - start) * 1000, 1)

        if resp.status_code >= 400:
            logger.warning("Gemini backup returned HTTP %s", resp.status_code)
            raise self._classify_http_error(resp.status_code)

        body = resp.json()
        candidates = body.get("candidates") or []
        if not candidates:
            raise ProviderError(
                provider=self.provider_name,
                error_type="empty_response",
                message="Google Gemini returned no candidates.",
                status_code=502,
            )
        parts = (candidates[0].get("content") or {}).get("parts") or []
        text = "".join(p.get("text", "") for p in parts).strip()
        if not text:
            raise ProviderError(
                provider=self.provider_name,
                error_type="empty_response",
                message="Google Gemini returned empty text.",
                status_code=502,
            )

        return AIResponse(
            text=text,
            provider=self.provider_name,
            model=self.model_name,
            latency_ms=latency_ms,
        )
