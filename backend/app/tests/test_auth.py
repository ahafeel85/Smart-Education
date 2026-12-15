"""Authentication & Role-Based Access Control tests."""


def test_health_endpoint(test_env):
    resp = test_env["client"].get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_register_student_and_teacher(test_env):
    client = test_env["client"]
    r_student = client.post(
        "/api/v1/auth/register",
        json={
            "email": "new.student@example.edu",
            "password": "securepassword123",
            "full_name": "Sam Student",
            "role": "student",
        },
    )
    assert r_student.status_code == 201
    assert r_student.json()["data"]["role"] == "student"

    r_teacher = client.post(
        "/api/v1/auth/register",
        json={
            "email": "new.teacher@example.edu",
            "password": "securepassword123",
            "full_name": "Taylor Teacher",
            "role": "teacher",
        },
    )
    assert r_teacher.status_code == 201
    assert r_teacher.json()["data"]["role"] == "teacher"


def test_cannot_self_register_as_admin(test_env):
    resp = test_env["client"].post(
        "/api/v1/auth/register",
        json={
            "email": "evil@example.edu",
            "password": "securepassword123",
            "full_name": "Not Allowed",
            "role": "admin",
        },
    )
    assert resp.status_code == 422


def test_protected_endpoints_require_jwt(test_env):
    client = test_env["client"]
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/profile").status_code == 401


def test_role_restrictions_enforced(test_env):
    client = test_env["client"]
    # Student cannot access teacher/admin dashboards or question generator
    assert client.get("/api/v1/dashboard/teacher", headers=test_env["student_headers"]).status_code == 403
    assert client.get("/api/v1/dashboard/admin", headers=test_env["student_headers"]).status_code == 403
    assert client.get("/api/v1/questions/papers", headers=test_env["student_headers"]).status_code == 403

    # Teacher can access teacher dashboard, not admin dashboard
    assert client.get("/api/v1/dashboard/teacher", headers=test_env["teacher_headers"]).status_code == 200
    assert client.get("/api/v1/dashboard/admin", headers=test_env["teacher_headers"]).status_code == 403

    # Admin can access admin dashboard
    assert client.get("/api/v1/dashboard/admin", headers=test_env["admin_headers"]).status_code == 200


def test_turnstile_required_when_secret_configured():
    from app.core.config import Settings
    from app.core.exceptions import EduMindException
    from app.services.turnstile_service import TurnstileService

    svc = TurnstileService(Settings(TURNSTILE_SECRET_KEY="test-turnstile-secret"))
    assert svc.is_enabled is True
    try:
        svc.verify(None)
        assert False, "Expected EduMindException when Turnstile token is missing"
    except EduMindException as exc:
        assert exc.status_code == 400
        assert exc.error_code == "TURNSTILE_REQUIRED"
