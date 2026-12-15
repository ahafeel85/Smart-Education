"""Tests for modern Supabase Publishable/Secret keys, JWKS JWT verification, and private Storage ACLs."""

import fitz

from app.core.config import Settings
from app.core.security import verify_supabase_token


def _make_sample_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    raw = doc.tobytes()
    doc.close()
    return raw


def test_modern_supabase_publishable_and_secret_key_resolution():
    s = Settings(
        _env_file=None,
        SUPABASE_URL="https://proj.supabase.co",
        SUPABASE_PUBLISHABLE_KEY="sb_publishable_demo",
        SUPABASE_SECRET_KEY="sb_secret_demo",
    )
    assert s.is_supabase_configured is True
    assert s.effective_supabase_publishable_key == "sb_publishable_demo"
    assert s.effective_supabase_secret_key == "sb_secret_demo"
    assert s.supabase_jwt_secret == ""  # Not required for modern JWKS verification


def test_jwks_verification_without_jwt_secret(monkeypatch):
    """Verify ES256/RS256 tokens via JWKS without needing SUPABASE_JWT_SECRET."""
    import jwt
    from cryptography.hazmat.primitives.asymmetric import rsa

    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()

    token = jwt.encode(
        {
            "sub": "student-jwks-1",
            "email": "jwks@example.edu",
            "app_metadata": {"role": "student"},
        },
        private_key,
        algorithm="RS256",
        headers={"kid": "test-kid-1"},
    )

    class _DummySigningKey:
        key = public_key

    class _DummyJWKSClient:
        def get_signing_key_from_jwt(self, _tok: str):
            return _DummySigningKey()

    monkeypatch.setattr("app.core.security._get_jwks_client", lambda _url: _DummyJWKSClient())

    settings = Settings(
        _env_file=None,
        SUPABASE_URL="https://proj.supabase.co",
        SUPABASE_PUBLISHABLE_KEY="sb_publishable_demo",
        SUPABASE_JWT_SECRET="",
    )
    identity = verify_supabase_token(token, settings)
    assert identity["id"] == "student-jwks-1"
    assert identity["role"] == "student"


def test_private_storage_upload_and_authorized_signed_downloads(test_env):
    client = test_env["client"]
    pdf_bytes = _make_sample_pdf_bytes("Binary search halves a sorted array in O(log n) steps.")

    # Student-1 uploads PDF submission
    upload_resp = client.post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "Computer Science",
            "topic": "Algorithms",
            "question": "Explain binary search complexity.",
            "maximum_marks": "10",
            "model_answer": "Sorted array, midpoint halving gives O(log n).",
            "marking_rubric": "Concept 5, Method 5",
        },
        files={"file": ("answer.pdf", pdf_bytes, "application/pdf")},
    )
    assert upload_resp.status_code == 200
    eval_id = upload_resp.json()["data"]["evaluation_id"]

    # 1. Student-1 CAN get signed download URL for their own submission
    own_dl = client.get(
        f"/api/v1/exams/results/{eval_id}/attachment",
        headers=test_env["student_headers"],
    )
    assert own_dl.status_code == 200
    assert "signed_url" in own_dl.json()["data"]
    assert "exam-submissions/student-1/" in own_dl.json()["data"]["storage_path"]

    # 2. Student-2 CANNOT access Student-1's private submission (403)
    other_student = client.get(
        f"/api/v1/exams/results/{eval_id}/attachment",
        headers=test_env["student2_headers"],
    )
    assert other_student.status_code == 403

    # 3. Authorized Teacher-1 (assigned to class-10a) CAN access Student-1's submission
    teacher_dl = client.get(
        f"/api/v1/exams/results/{eval_id}/attachment",
        headers=test_env["teacher_headers"],
    )
    assert teacher_dl.status_code == 200
    assert teacher_dl.json()["data"]["expires_in_seconds"] == 300

    # 4. Admin CAN access submission
    admin_dl = client.get(
        f"/api/v1/exams/results/{eval_id}/attachment",
        headers=test_env["admin_headers"],
    )
    assert admin_dl.status_code == 200

    # 5. Unauthenticated user CANNOT access (401)
    assert client.get(f"/api/v1/exams/results/{eval_id}/attachment").status_code == 401
