"""Failover manager with retries, exponential backoff, circuit breakers, dedupe, and metrics."""

import hashlib
import logging
import threading
import time
from collections import deque
from datetime import datetime, timezone
from typing import Any, Deque, Dict, Optional

from app.core.exceptions import EduMindException, ExternalServiceError
from app.services.ai.base_provider import AIRequest, AIResponse, BaseAIProvider, ProviderError
from app.services.ai.circuit_breaker import CircuitBreaker

logger = logging.getLogger("edumind.ai.failover")


class FallbackManager:
    """Executes Primary (NVIDIA NIM) -> Backup (Google Gemini) with resilience & telemetry."""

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
        self.timeout_seconds = timeout_seconds
        self.max_retries = max(0, max_retries)
        self.retry_backoff_seconds = max(0.0, retry_backoff_seconds)

        self.breakers: Dict[str, CircuitBreaker] = {
            primary.provider_name: CircuitBreaker(breaker_threshold, breaker_cooldown_seconds),
            backup.provider_name: CircuitBreaker(breaker_threshold, breaker_cooldown_seconds),
        }

        self._lock = threading.Lock()
        self._in_flight: Dict[str, float] = {}
        self._total_requests = 0
        self._successful_requests = 0
        self._failed_requests = 0
        self._provider_switches = 0
        self._active_provider = primary.provider_name
        self._latencies_ms: Deque[float] = deque(maxlen=200)
        self._provider_stats: Dict[str, Dict[str, int]] = {
            primary.provider_name: {"success": 0, "failure": 0},
            backup.provider_name: {"success": 0, "failure": 0},
        }
        self._error_history: Deque[Dict[str, Any]] = deque(maxlen=30)

    def _record_error(self, provider: str, error_type: str, message: str) -> None:
        with self._lock:
            self._provider_stats.setdefault(provider, {"success": 0, "failure": 0})["failure"] += 1
            self._error_history.appendleft(
                {
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "provider": provider,
                    "error_type": error_type,
                    "message": message,
                }
            )

    def _record_success(self, provider: str, latency_ms: float) -> None:
        with self._lock:
            self._successful_requests += 1
            self._active_provider = provider
            self._latencies_ms.append(latency_ms)
            self._provider_stats.setdefault(provider, {"success": 0, "failure": 0})["success"] += 1

    def _acquire_dedupe_slot(self, dedupe_key: Optional[str]) -> Optional[str]:
        if not dedupe_key:
            return None
        digest = hashlib.sha256(dedupe_key.encode("utf-8")).hexdigest()[:24]
        now = time.monotonic()
        with self._lock:
            # Purge stale in-flight entries (>30s)
            stale = [k for k, ts in self._in_flight.items() if (now - ts) > 30.0]
            for k in stale:
                del self._in_flight[k]
            if digest in self._in_flight:
                raise EduMindException(
                    "Duplicate request already in progress. Please wait a moment.",
                    status_code=409,
                    error_code="DUPLICATE_REQUEST",
                )
            self._in_flight[digest] = now
        return digest

    def _release_dedupe_slot(self, digest: Optional[str]) -> None:
        if not digest:
            return
        with self._lock:
            self._in_flight.pop(digest, None)

    def _call_with_retries(self, provider: BaseAIProvider, request: AIRequest) -> AIResponse:
        breaker = self.breakers[provider.provider_name]
        if not breaker.allow_request():
            err = ProviderError(
                provider=provider.provider_name,
                error_type="server_error",
                message=f"{provider.provider_name} circuit breaker is open.",
                status_code=503,
            )
            self._record_error(provider.provider_name, "circuit_open", err.message)
            raise err

        last_err: Optional[ProviderError] = None
        for attempt in range(self.max_retries + 1):
            try:
                resp = provider.generate(request, timeout=self.timeout_seconds)
                breaker.record_success()
                return resp
            except ProviderError as exc:
                last_err = exc
                self._record_error(provider.provider_name, exc.error_type, exc.message)
                if not exc.is_failover_eligible:
                    # Ordinary user input error — do not trip breaker or fail over
                    raise
                breaker.record_failure()
                if exc.is_retryable and attempt < self.max_retries:
                    delay = self.retry_backoff_seconds * (2 ** attempt)
                    if delay > 0:
                        time.sleep(delay)
                    continue
                raise

        assert last_err is not None
        raise last_err

    def execute(
        self,
        request: AIRequest,
        dedupe_key: Optional[str] = None,
    ) -> AIResponse:
        digest = self._acquire_dedupe_slot(dedupe_key)
        with self._lock:
            self._total_requests += 1

        try:
            # 1. Always attempt PRIMARY (NVIDIA NIM) first
            try:
                resp = self._call_with_retries(self.primary, request)
                self._record_success(self.primary.provider_name, resp.latency_ms)
                return resp
            except ProviderError as primary_err:
                if not primary_err.is_failover_eligible:
                    with self._lock:
                        self._failed_requests += 1
                    raise EduMindException(
                        primary_err.message,
                        status_code=primary_err.status_code or 400,
                        error_code="AI_BAD_REQUEST",
                    ) from primary_err

                logger.warning(
                    "Primary provider '%s' failed (%s). Switching to backup '%s'.",
                    self.primary.provider_name,
                    primary_err.error_type,
                    self.backup.provider_name,
                )

                # 2. Automatic failover to BACKUP (Google Gemini)
                try:
                    backup_resp = self._call_with_retries(self.backup, request)
                    with self._lock:
                        self._provider_switches += 1
                    self._record_success(self.backup.provider_name, backup_resp.latency_ms)
                    backup_resp.fallback_used = True
                    backup_resp.fallback_reason = primary_err.error_type
                    return backup_resp
                except ProviderError as backup_err:
                    with self._lock:
                        self._failed_requests += 1
                        self._active_provider = "unavailable"
                    logger.error(
                        "Both AI providers failed. Primary=%s (%s), Backup=%s (%s)",
                        self.primary.provider_name,
                        primary_err.error_type,
                        self.backup.provider_name,
                        backup_err.error_type,
                    )
                    raise ExternalServiceError(
                        "Our AI tutors are temporarily unavailable. Please try again in a few moments.",
                        status_code=503,
                    ) from backup_err
        finally:
            self._release_dedupe_slot(digest)

    def _provider_health_label(self, provider: BaseAIProvider) -> str:
        if not provider.is_configured:
            return "not_configured"
        cb_state = self.breakers[provider.provider_name].status()["state"]
        if cb_state == "open":
            return "degraded"
        if cb_state == "half_open":
            return "recovering"
        return "healthy"

    def get_metrics(self) -> Dict[str, Any]:
        with self._lock:
            avg_ms = (
                round(sum(self._latencies_ms) / len(self._latencies_ms), 1)
                if self._latencies_ms
                else 0.0
            )
            return {
                "primary_provider": self.primary.provider_name,
                "backup_provider": self.backup.provider_name,
                "active_provider": self._active_provider,
                "nvidia": {
                    "status": self._provider_health_label(self.primary),
                    "configured": self.primary.is_configured,
                    "model": self.primary.model_name,
                    "circuit_breaker": self.breakers[self.primary.provider_name].status(),
                    "stats": dict(self._provider_stats.get(self.primary.provider_name, {})),
                },
                "gemini": {
                    "status": self._provider_health_label(self.backup),
                    "configured": self.backup.is_configured,
                    "model": self.backup.model_name,
                    "circuit_breaker": self.breakers[self.backup.provider_name].status(),
                    "stats": dict(self._provider_stats.get(self.backup.provider_name, {})),
                },
                "total_requests": self._total_requests,
                "successful_requests": self._successful_requests,
                "failed_requests": self._failed_requests,
                "average_response_time_ms": avg_ms,
                "automatic_provider_switches": self._provider_switches,
                "timeout_seconds": self.timeout_seconds,
                "max_retries": self.max_retries,
                "error_history": list(self._error_history),
            }
