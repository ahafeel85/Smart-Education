"""NVIDIA NIM Primary AI Provider (OpenAI-compatible Chat Completions API)."""

import json
import logging
import time
from typing import Any, Dict, Iterator, List

import httpx

from app.core.config import Settings
from app.services.ai.base_provider import AIRequest, AIResponse, BaseAIProvider, ProviderError

logger = logging.getLogger("edumind.ai.nvidia")


class NvidiaNIMProvider(BaseAIProvider):
    """Primary AI provider backed by NVIDIA NIM (/v1/chat/completions)."""

    provider_name = "nvidia"

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._model_override: str | None = None

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.nvidia_api_key and self.settings.nvidia_base_url)

    @property
    def model_name(self) -> str:
        return self._model_override or self.settings.nvidia_model

    def set_model(self, model: str) -> None:
        self._model_override = model.strip()

    @property
    def _endpoint(self) -> str:
        return f"{self.settings.nvidia_base_url.rstrip('/')}/chat/completions"

    def _build_messages(self, request: AIRequest) -> List[Dict[str, str]]:
        messages: List[Dict[str, str]] = []
        if request.system_instruction:
            messages.append({"role": "system", "content": request.system_instruction})
        for item in request.history:
            role = item.get("role", "user")
            if role not in {"user", "assistant", "system"}:
                role = "user"
            content = item.get("content", "")
            if content:
                messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": request.prompt})
        return messages

    def _headers(self) -> Dict[str, str]:
        return {
            "Authorization": f"Bearer {self.settings.nvidia_api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    def _classify_http_error(self, status_code: int) -> ProviderError:
        if status_code in {401, 403}:
            return ProviderError(
                provider=self.provider_name,
                error_type="auth_error",
                message="NVIDIA NIM authentication failed (invalid or expired API key).",
                status_code=status_code,
            )
        if status_code == 429:
            return ProviderError(
                provider=self.provider_name,
                error_type="rate_limit",
                message="NVIDIA NIM rate limit reached.",
                status_code=status_code,
            )
        if status_code >= 500:
            return ProviderError(
                provider=self.provider_name,
                error_type="server_error",
                message=f"NVIDIA NIM server error ({status_code}).",
                status_code=status_code,
            )
        return ProviderError(
            provider=self.provider_name,
            error_type="user_error",
            message=f"NVIDIA NIM rejected request ({status_code}).",
            status_code=status_code,
        )

    def generate(self, request: AIRequest, timeout: float = 25.0) -> AIResponse:
        if not self.is_configured:
            raise ProviderError(
                provider=self.provider_name,
                error_type="not_configured",
                message="NVIDIA NIM API key is not configured.",
                status_code=503,
            )

        payload: Dict[str, Any] = {
            "model": self.model_name,
            "messages": self._build_messages(request),
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
            "stream": False,
        }

        start = time.perf_counter()
        try:
            resp = httpx.post(
                self._endpoint,
                headers=self._headers(),
                json=payload,
                timeout=timeout,
            )
        except httpx.TimeoutException as exc:
            raise ProviderError(
                provider=self.provider_name,
                error_type="timeout",
                message="NVIDIA NIM request timed out.",
                status_code=504,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderError(
                provider=self.provider_name,
                error_type="connection_error",
                message="Could not connect to NVIDIA NIM API.",
                status_code=502,
            ) from exc

        latency_ms = round((time.perf_counter() - start) * 1000, 1)

        if resp.status_code >= 400:
            logger.warning("NVIDIA NIM returned HTTP %s", resp.status_code)
            raise self._classify_http_error(resp.status_code)

        body = resp.json()
        choices = body.get("choices") or []
        if not choices:
            raise ProviderError(
                provider=self.provider_name,
                error_type="empty_response",
                message="NVIDIA NIM returned no completion choices.",
                status_code=502,
            )
        text = ((choices[0].get("message") or {}).get("content") or "").strip()
        if not text:
            raise ProviderError(
                provider=self.provider_name,
                error_type="empty_response",
                message="NVIDIA NIM returned empty content.",
                status_code=502,
            )

        return AIResponse(
            text=text,
            provider=self.provider_name,
            model=self.model_name,
            latency_ms=latency_ms,
        )

    def stream_generate(self, request: AIRequest, timeout: float = 25.0) -> Iterator[str]:
        if not self.is_configured:
            raise ProviderError(
                provider=self.provider_name,
                error_type="not_configured",
                message="NVIDIA NIM API key is not configured.",
                status_code=503,
            )

        payload: Dict[str, Any] = {
            "model": self.model_name,
            "messages": self._build_messages(request),
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
            "stream": True,
        }

        try:
            with httpx.stream(
                "POST",
                self._endpoint,
                headers={**self._headers(), "Accept": "text/event-stream"},
                json=payload,
                timeout=timeout,
            ) as resp:
                if resp.status_code >= 400:
                    raise self._classify_http_error(resp.status_code)
                for line in resp.iter_lines():
                    if not line or not line.startswith("data:"):
                        continue
                    chunk = line[5:].strip()
                    if chunk == "[DONE]":
                        break
                    try:
                        data = json.loads(chunk)
                        delta = ((data.get("choices") or [{}])[0].get("delta") or {}).get("content")
                        if delta:
                            yield delta
                    except json.JSONDecodeError:
                        continue
        except httpx.TimeoutException as exc:
            raise ProviderError(
                provider=self.provider_name,
                error_type="timeout",
                message="NVIDIA NIM stream timed out.",
                status_code=504,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderError(
                provider=self.provider_name,
                error_type="connection_error",
                message="NVIDIA NIM stream connection failed.",
                status_code=502,
            ) from exc
