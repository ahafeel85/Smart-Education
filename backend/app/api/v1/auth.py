"""Authentication and Profile API endpoints."""

from typing import Any, Dict

from fastapi import APIRouter, Depends, Request, status

from app.core.dependencies import get_current_user, rate_limiter
from app.schemas.auth import RegisterRequest
from app.services.supabase_service import SupabaseService, get_supabase_service
from app.services.turnstile_service import TurnstileService, get_turnstile_service
from app.utils.response_formatter import success_response

router = APIRouter(prefix="/auth", tags=["Authentication"], dependencies=[Depends(rate_limiter)])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(
    payload: RegisterRequest,
    request: Request,
    supabase: SupabaseService = Depends(get_supabase_service),
    turnstile: TurnstileService = Depends(get_turnstile_service),
) -> Dict[str, Any]:
    """Register a student or teacher account via Supabase Auth + profiles table.

    Self-assignment of the 'admin' role is strictly rejected by schema validation.
    Validates Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured.
    """
    remote_ip = request.client.host if request.client else None
    turnstile.verify(payload.turnstile_token, remote_ip=remote_ip)
    profile = supabase.register_auth_user(
        email=payload.email,
        password=payload.password,
        full_name=payload.full_name,
        role=payload.role,
        grade=payload.grade,
        academic_level=payload.academic_level,
    )
    return success_response(profile, message="Account registered successfully.")


@router.get("/profile")
def get_profile(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Return the authenticated user's profile derived from verified JWT."""
    profile = current_user.get("profile") or {
        "id": current_user["id"],
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "role": current_user["role"],
    }
    return success_response(profile)


@router.get("/me")
def get_me(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Return lightweight authenticated identity and role."""
    return success_response(
        {
            "id": current_user["id"],
            "email": current_user["email"],
            "full_name": current_user["full_name"],
            "role": current_user["role"],
        }
    )
