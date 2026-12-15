"""Supabase REST, Auth, and Storage service layer."""

import logging
from typing import Any, Dict, List, Optional

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import ExternalServiceError

logger = logging.getLogger("edumind.supabase")


class SupabaseService:
    """Thin, reliable REST client for Supabase PostgREST, Auth, and Storage."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.base_url = settings.supabase_url.rstrip("/")

    def _ensure_configured(self) -> None:
        if not self.settings.is_supabase_configured:
            raise ExternalServiceError(
                "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env.",
                status_code=503,
            )

    def _headers(self, use_service_role: bool = True, access_token: Optional[str] = None) -> Dict[str, str]:
        self._ensure_configured()
        key = (
            self.settings.effective_supabase_secret_key
            if (use_service_role and self.settings.effective_supabase_secret_key)
            else self.settings.effective_supabase_publishable_key
        )
        bearer = access_token or key
        return {
            "apikey": key,
            "Authorization": f"Bearer {bearer}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    # --- Generic PostgREST helpers ---
    def select(
        self,
        table: str,
        params: Optional[Dict[str, str]] = None,
        use_service_role: bool = True,
        access_token: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/rest/v1/{table}"
        try:
            resp = httpx.get(
                url,
                headers=self._headers(use_service_role=use_service_role, access_token=access_token),
                params=params or {},
                timeout=15.0,
            )
        except httpx.HTTPError as exc:
            logger.error("Supabase SELECT error on %s: %s", table, exc)
            raise ExternalServiceError("Database query failed.") from exc

        if resp.status_code >= 400:
            logger.error("Supabase SELECT %s failed (%s): %s", table, resp.status_code, resp.text)
            raise ExternalServiceError(f"Database read error on {table}.")
        return resp.json() if resp.text else []

    def insert(
        self,
        table: str,
        payload: Dict[str, Any] | List[Dict[str, Any]],
        use_service_role: bool = True,
        access_token: Optional[str] = None,
        on_conflict: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/rest/v1/{table}"
        headers = self._headers(use_service_role=use_service_role, access_token=access_token)
        params = None
        if on_conflict:
            headers["Prefer"] = "resolution=merge-duplicates,return=representation"
            params = {"on_conflict": on_conflict}
        try:
            resp = httpx.post(
                url,
                headers=headers,
                params=params,
                json=payload,
                timeout=15.0,
            )
        except httpx.HTTPError as exc:
            logger.error("Supabase INSERT error on %s: %s", table, exc)
            raise ExternalServiceError("Database insert failed.") from exc

        if resp.status_code >= 400:
            logger.error("Supabase INSERT %s failed (%s): %s", table, resp.status_code, resp.text)
            raise ExternalServiceError(f"Database write error on {table}.")
        return resp.json() if resp.text else []

    def update(
        self,
        table: str,
        filters: Dict[str, str],
        payload: Dict[str, Any],
        use_service_role: bool = True,
        access_token: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/rest/v1/{table}"
        try:
            resp = httpx.patch(
                url,
                headers=self._headers(use_service_role=use_service_role, access_token=access_token),
                params=filters,
                json=payload,
                timeout=15.0,
            )
        except httpx.HTTPError as exc:
            logger.error("Supabase UPDATE error on %s: %s", table, exc)
            raise ExternalServiceError("Database update failed.") from exc

        if resp.status_code >= 400:
            logger.error("Supabase UPDATE %s failed (%s): %s", table, resp.status_code, resp.text)
            raise ExternalServiceError(f"Database update error on {table}.")
        return resp.json() if resp.text else []

    def delete(
        self,
        table: str,
        filters: Dict[str, str],
        use_service_role: bool = True,
        access_token: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/rest/v1/{table}"
        try:
            resp = httpx.delete(
                url,
                headers=self._headers(use_service_role=use_service_role, access_token=access_token),
                params=filters,
                timeout=15.0,
            )
        except httpx.HTTPError as exc:
            logger.error("Supabase DELETE error on %s: %s", table, exc)
            raise ExternalServiceError("Database delete failed.") from exc

        if resp.status_code >= 400:
            logger.error("Supabase DELETE %s failed (%s): %s", table, resp.status_code, resp.text)
            raise ExternalServiceError(f"Database delete error on {table}.")
        return resp.json() if resp.text else []

    # --- Auth & Profile helpers ---
    def get_profile(self, user_id: str) -> Optional[Dict[str, Any]]:
        if not self.settings.is_supabase_configured:
            return None
        rows = self.select("profiles", {"id": f"eq.{user_id}", "select": "*"})
        return rows[0] if rows else None

    def register_auth_user(
        self,
        email: str,
        password: str,
        full_name: str,
        role: str,
        grade: Optional[str] = None,
        academic_level: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Create a Supabase Auth user via Admin API (with app_metadata.role) and profile row."""
        self._ensure_configured()
        if role not in {"student", "teacher"}:
            raise ExternalServiceError("Invalid registration role.", status_code=400)

        url = f"{self.base_url}/auth/v1/admin/users"
        body = {
            "email": email,
            "password": password,
            "email_confirm": True,
            "app_metadata": {"role": role},
            "user_metadata": {"full_name": full_name},
        }
        try:
            resp = httpx.post(url, headers=self._headers(use_service_role=True), json=body, timeout=15.0)
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Unable to reach Supabase Auth.") from exc

        if resp.status_code >= 400:
            detail = resp.json().get("msg") or resp.json().get("message") or resp.text
            raise ExternalServiceError(f"Registration failed: {detail}", status_code=400)

        auth_user = resp.json()
        user_id = auth_user["id"]
        profile_rows = self.insert(
            "profiles",
            {
                "id": user_id,
                "email": email,
                "full_name": full_name,
                "role": role,
                "grade": grade,
                "academic_level": academic_level,
            },
            on_conflict="id",
        )
        return profile_rows[0] if profile_rows else {
            "id": user_id,
            "email": email,
            "full_name": full_name,
            "role": role,
        }

    # --- Storage helpers (private bucket + signed downloads) ---
    def upload_file(
        self,
        object_path: str,
        raw_bytes: bytes,
        content_type: str,
    ) -> str:
        """Upload original document to private Supabase Storage bucket using backend Secret key."""
        self._ensure_configured()
        bucket = self.settings.supabase_storage_bucket
        clean_path = object_path.lstrip("/")
        url = f"{self.base_url}/storage/v1/object/{bucket}/{clean_path}"
        secret_key = self.settings.effective_supabase_secret_key
        if not secret_key:
            raise ExternalServiceError(
                "SUPABASE_SECRET_KEY is required on the backend for private Storage uploads.",
                status_code=503,
            )
        headers = {
            "apikey": secret_key,
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": content_type,
            "x-upsert": "true",
        }
        try:
            resp = httpx.post(url, headers=headers, content=raw_bytes, timeout=20.0)
        except httpx.HTTPError as exc:
            logger.error("Supabase storage upload error: %s", exc)
            raise ExternalServiceError("Failed to upload file to Supabase Storage.") from exc

        if resp.status_code >= 400:
            logger.error("Supabase storage upload failed (%s): %s", resp.status_code, resp.text)
            raise ExternalServiceError("Storage upload rejected by Supabase.")
        return f"{bucket}/{clean_path}"

    def create_signed_download_url(self, storage_path: str, expires_in: int = 300) -> str:
        """Generate a short-lived signed download URL for a private exam-submissions object."""
        self._ensure_configured()
        bucket = self.settings.supabase_storage_bucket
        clean_path = storage_path.lstrip("/")
        if clean_path.startswith(f"{bucket}/"):
            clean_path = clean_path[len(bucket) + 1 :]
        secret_key = self.settings.effective_supabase_secret_key
        if not secret_key:
            raise ExternalServiceError(
                "SUPABASE_SECRET_KEY is required to sign private Storage download URLs.",
                status_code=503,
            )
        url = f"{self.base_url}/storage/v1/object/sign/{bucket}/{clean_path}"
        headers = {
            "apikey": secret_key,
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
        }
        try:
            resp = httpx.post(url, headers=headers, json={"expiresIn": expires_in}, timeout=15.0)
        except httpx.HTTPError as exc:
            logger.error("Supabase signed URL error: %s", exc)
            raise ExternalServiceError("Failed to generate signed download URL.") from exc

        if resp.status_code >= 400:
            logger.error("Supabase signed URL failed (%s): %s", resp.status_code, resp.text)
            raise ExternalServiceError("Could not sign Storage object URL.")

        signed_rel = resp.json().get("signedURL") or ""
        if signed_rel.startswith("http"):
            return signed_rel
        return f"{self.base_url}/storage/v1{signed_rel}"

    def check_database_connectivity(self) -> bool:
        """Verify live PostgREST connectivity without exposing any sensitive data."""
        if not self.settings.is_supabase_configured:
            return False
        try:
            self.select("profiles", {"select": "id", "limit": "1"})
            return True
        except Exception:
            return False

    def consume_rate_limit(self, bucket_key: str, limit: int, window_seconds: int = 60) -> bool:
        """Atomically consume a shared Postgres-backed API rate-limit slot."""
        self._ensure_configured()
        if not self.settings.effective_supabase_secret_key:
            raise ExternalServiceError(
                "SUPABASE_SECRET_KEY is required for the shared API rate limiter.",
                status_code=503,
            )
        try:
            response = httpx.post(
                f"{self.base_url}/rest/v1/rpc/consume_api_rate_limit",
                headers=self._headers(use_service_role=True),
                json={
                    "p_bucket_key": bucket_key,
                    "p_limit": limit,
                    "p_window_seconds": window_seconds,
                },
                timeout=5.0,
            )
        except httpx.HTTPError as exc:
            logger.error("Supabase rate-limit RPC failed: %s", exc)
            raise ExternalServiceError("Shared rate limiter is unavailable.", status_code=503) from exc
        if response.status_code >= 400:
            logger.error("Supabase rate-limit RPC failed (%s): %s", response.status_code, response.text)
            raise ExternalServiceError("Shared rate limiter is unavailable.", status_code=503)
        return response.json() is True

    def is_teacher_authorized_for_student(self, teacher_id: str, student_id: str) -> bool:
        """Verify teacher is assigned to at least one class containing student_id."""
        assignments = self.select(
            "teacher_assignments",
            {"teacher_id": f"eq.{teacher_id}", "select": "class_id"},
        )
        class_ids = [row["class_id"] for row in assignments if row.get("class_id")]
        if not class_ids:
            return False
        in_clause = f"({','.join(class_ids)})"
        memberships = self.select(
            "class_memberships",
            {
                "class_id": f"in.{in_clause}",
                "student_id": f"eq.{student_id}",
                "select": "id",
            },
        )
        return len(memberships) > 0


def get_supabase_service(
    settings: Settings = Depends(get_settings),
) -> SupabaseService:
    return SupabaseService(settings)
