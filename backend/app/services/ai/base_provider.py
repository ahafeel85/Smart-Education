"""Common AI provider interface, request/response models, and typed provider errors."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Dict, Iterator, List, Optional


class ProviderError(Exception):
    """Normalized exception raised by AI providers for failover routing."""

    FAILOVER_TYPES = {
        "timeout",
        "rate_limit",
        "server_error",
        "connection_error",
        "auth_error",
        "not_configured",
        "empty_response",
    }

    def __init__(
        self,
        provider: str,
        error_type: str,
        message: str,
        status_code: Optional[int] = None,
    ) -> None:
        super().__init__(message)
        self.provider = provider
        self.error_type = error_type
        self.message = message
        self.status_code = status_code

    @property
    def is_failover_eligible(self) -> bool:
        """Ordinary user/input validation errors must NOT trigger provider failover."""
        return self.error_type in self.FAILOVER_TYPES

    @property
    def is_retryable(self) -> bool:
        """Only transient network/rate/server errors should be retried before failover."""
        return self.error_type in {"timeout", "rate_limit", "server_error", "connection_error"}


@dataclass
class AIRequest:
    prompt: str
    system_instruction: str = ""
    history: List[Dict[str, str]] = field(default_factory=list)
    temperature: float = 0.5
    max_tokens: int = 1024
    stream: bool = False


@dataclass
class AIResponse:
    text: str
    provider: str
    model: str
    latency_ms: float = 0.0
    fallback_used: bool = False
    fallback_reason: Optional[str] = None


class BaseAIProvider(ABC):
    """Abstract base class so additional AI providers can be plugged in easily."""

    provider_name: str = "base"

    @property
    @abstractmethod
    def is_configured(self) -> bool:
        """Return True when required credentials/config are present."""

    @property
    @abstractmethod
    def model_name(self) -> str:
        """Return the currently configured model identifier."""

    @abstractmethod
    def generate(self, request: AIRequest, timeout: float = 25.0) -> AIResponse:
        """Generate a complete response for the given request."""

    def stream_generate(self, request: AIRequest, timeout: float = 25.0) -> Iterator[str]:
        """Stream text chunks; defaults to yielding the full response if streaming is unsupported."""
        resp = self.generate(request, timeout=timeout)
        yield resp.text
