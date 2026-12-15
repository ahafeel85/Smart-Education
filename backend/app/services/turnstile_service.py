"""Cloudflare Turnstile server-side token verification service."""

from typing import Optional

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import EduMindException

TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


class TurnstileService:
    """Verifies Cloudflare Turnstile tokens server-side when TURNSTILE_SECRET_KEY is set."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    @property
    def is_enabled(self) -> bool:
        return bool(self.settings.turnstile_secret_key)

    def verify(self, token: Optional[str], remote_ip: Optional[str] = None) -> None:
        if not self.is_enabled:
            return
        if not token or not token.strip():
            raise EduMindException(
                "Human verification (Cloudflare Turnstile) is required.",
                status_code=400,
                error_code="TURNSTILE_REQUIRED",
            )

        form_data = {
            "secret": self.settings.turnstile_secret_key,
            "response": token.strip(),
        }
        if remote_ip:
            form_data["remoteip"] = remote_ip

        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(TURNSTILE_VERIFY_URL, data=form_data)
                data = resp.json()
        except Exception as exc:
            raise EduMindException(
                f"Could not verify Cloudflare Turnstile token: {exc}",
                status_code=503,
                error_code="TURNSTILE_UNAVAILABLE",
            ) from exc

        if not data.get("success"):
            raise EduMindException(
                "Cloudflare Turnstile verification failed. Please retry.",
                status_code=400,
                error_code="TURNSTILE_INVALID",
            )


def get_turnstile_service(
    settings: Settings = Depends(get_settings),
) -> TurnstileService:
    return TurnstileService(settings)
