"""Supabase JWT verification (JWKS asymmetric primary, Auth API & legacy HS256 fallback)."""

from functools import lru_cache
from typing import Any, Dict

import httpx
import jwt
from jwt import InvalidTokenError, PyJWKClient

from app.core.config import Settings
from app.core.exceptions import AuthenticationError


@lru_cache(maxsize=8)
def _get_jwks_client(jwks_url: str) -> PyJWKClient:
    """Cached JWKS client for fast, zero-secret asymmetric JWT verification."""
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=3600)


def _extract_identity(payload: Dict[str, Any]) -> Dict[str, Any]:
    user_id = payload.get("sub") or payload.get("id")
    if not user_id:
        raise AuthenticationError("Token missing subject claim")
    # Security: NEVER trust user_metadata for role authorization — only app_metadata
    app_meta = payload.get("app_metadata") or {}
    return {
        "id": user_id,
        "email": payload.get("email", ""),
        "role": app_meta.get("role"),
        "raw_claims": payload,
    }


def verify_supabase_token(token: str, settings: Settings) -> Dict[str, Any]:
    """Verify a Supabase access JWT without requiring SUPABASE_JWT_SECRET.

    Verification order:
    1. Asymmetric JWT (ES256 / RS256) via Supabase JWKS (`{SUPABASE_URL}/auth/v1/.well-known/jwks.json`).
    2. Legacy HS256 local verification when `SUPABASE_JWT_SECRET` is explicitly configured.
    3. Supabase Auth API (`GET {SUPABASE_URL}/auth/v1/user`) server-side verification.
    """
    if not token or not token.strip():
        raise AuthenticationError("Missing bearer token")

    try:
        unverified_header = jwt.get_unverified_header(token)
        alg = unverified_header.get("alg", "")
    except InvalidTokenError as exc:
        raise AuthenticationError(f"Malformed JWT header: {exc}") from exc

    # 1. Preferred modern path: Asymmetric JWKS verification (no shared secret needed)
    if alg in {"ES256", "RS256"} and settings.supabase_url:
        jwks_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        try:
            signing_key = _get_jwks_client(jwks_url).get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                options={"verify_aud": False},
            )
            return _extract_identity(payload)
        except InvalidTokenError as exc:
            raise AuthenticationError(f"Invalid or expired JWT (JWKS): {exc}") from exc
        except Exception:
            # Fall through to Supabase Auth /auth/v1/user if JWKS endpoint is temporarily unreachable
            pass

    # 2. Legacy HS256 path (only when SUPABASE_JWT_SECRET is explicitly set)
    if alg == "HS256" and settings.supabase_jwt_secret:
        try:
            payload = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                options={"verify_aud": False},
            )
            return _extract_identity(payload)
        except InvalidTokenError as exc:
            raise AuthenticationError(f"Invalid or expired token: {exc}") from exc

    # 3. Authoritative server-side verification via Supabase Auth API
    api_key = settings.effective_supabase_publishable_key or settings.effective_supabase_secret_key
    if settings.supabase_url and api_key:
        try:
            response = httpx.get(
                f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
                headers={
                    "Authorization": f"Bearer {token}",
                    "apikey": api_key,
                },
                timeout=10.0,
            )
        except httpx.HTTPError as exc:
            raise AuthenticationError(f"Unable to verify token with Supabase: {exc}") from exc

        if response.status_code != 200:
            raise AuthenticationError("Invalid or expired Supabase access token")

        return _extract_identity(response.json())

    raise AuthenticationError(
        "Supabase JWT verification is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY."
    )
