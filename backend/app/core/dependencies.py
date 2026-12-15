"""FastAPI dependencies for authentication, role checks, and rate limiting."""

import hashlib
from typing import Any, Callable, Dict, Iterable

from fastapi import Depends, Header, Request, status

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    AuthenticationError,
    AuthorizationError,
    EduMindException,
)
from app.core.security import verify_supabase_token
from app.services.supabase_service import SupabaseService, get_supabase_service


def rate_limiter(
    request: Request,
    settings: Settings = Depends(get_settings),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> None:
    """Enforce an atomic shared fixed-window limit across API instances."""
    client_ip = request.client.host if request.client else "unknown"
    bucket_key = hashlib.sha256(client_ip.encode("utf-8")).hexdigest()
    if not supabase.consume_rate_limit(
        bucket_key=bucket_key,
        limit=settings.rate_limit_requests_per_minute,
        window_seconds=60,
    ):
        raise EduMindException(
            detail="Rate limit exceeded. Please try again shortly.",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            error_code="RATE_LIMITED",
        )


def get_current_user(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Authenticate caller from Bearer token and resolve authoritative role."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AuthenticationError("Authorization header must be 'Bearer <token>'")

    token = authorization.split(" ", 1)[1].strip()
    verified = verify_supabase_token(token, settings)
    user_id = verified["id"]

    # Always prefer authoritative profile role from database when available
    profile = supabase.get_profile(user_id)
    role = (profile or {}).get("role") or verified.get("role") or "student"
    if role not in {"student", "teacher", "admin"}:
        role = "student"

    return {
        "id": user_id,
        "email": (profile or {}).get("email") or verified.get("email", ""),
        "full_name": (profile or {}).get("full_name", ""),
        "role": role,
        "profile": profile,
        "access_token": token,
    }


def require_roles(*allowed_roles: str) -> Callable[..., Dict[str, Any]]:
    allowed: Iterable[str] = set(allowed_roles)

    def _dependency(
        current_user: Dict[str, Any] = Depends(get_current_user),
    ) -> Dict[str, Any]:
        if current_user["role"] not in allowed:
            raise AuthorizationError(
                f"Role '{current_user['role']}' is not authorized for this resource."
            )
        return current_user

    return _dependency
