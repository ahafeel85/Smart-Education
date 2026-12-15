"""Thread-safe Circuit Breaker for AI provider fault isolation."""

import threading
import time
from typing import Dict


class CircuitBreaker:
    """Tracks consecutive provider failures and opens temporarily to avoid cascading timeouts."""

    def __init__(
        self,
        failure_threshold: int = 3,
        cooldown_seconds: float = 60.0,
    ) -> None:
        self.failure_threshold = max(1, failure_threshold)
        self.cooldown_seconds = max(1.0, cooldown_seconds)
        self._lock = threading.Lock()
        self._state = "closed"  # closed | open | half_open
        self._consecutive_failures = 0
        self._opened_at: float = 0.0

    def allow_request(self) -> bool:
        with self._lock:
            if self._state == "closed":
                return True
            if self._state == "open":
                if (time.monotonic() - self._opened_at) >= self.cooldown_seconds:
                    self._state = "half_open"
                    return True
                return False
            # half_open allows a probe request
            return True

    def record_success(self) -> None:
        with self._lock:
            self._consecutive_failures = 0
            self._state = "closed"
            self._opened_at = 0.0

    def record_failure(self) -> None:
        with self._lock:
            self._consecutive_failures += 1
            if self._consecutive_failures >= self.failure_threshold:
                self._state = "open"
                self._opened_at = time.monotonic()

    def reset(self) -> None:
        with self._lock:
            self._consecutive_failures = 0
            self._state = "closed"
            self._opened_at = 0.0

    def status(self) -> Dict[str, object]:
        with self._lock:
            remaining = 0.0
            if self._state == "open":
                remaining = max(
                    0.0,
                    round(self.cooldown_seconds - (time.monotonic() - self._opened_at), 1),
                )
            return {
                "state": self._state,
                "consecutive_failures": self._consecutive_failures,
                "failure_threshold": self.failure_threshold,
                "cooldown_remaining_seconds": remaining,
            }
