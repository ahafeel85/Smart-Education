"""AI Personal Tutor chat, modes, history, and ownership tests."""


def test_tutor_chat_and_history_lifecycle(test_env):
    client = test_env["client"]
    headers = test_env["student_headers"]

    # Create new conversation
    resp = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={
            "message": "Why does binary search take O(log n)?",
            "subject": "Computer Science",
            "mode": "explain_like_10",
        },
    )
    assert resp.status_code == 200
    session_id = resp.json()["data"]["session_id"]
    assert session_id

    # Follow-up in same session
    follow = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={
            "session_id": session_id,
            "message": "Give me a quick quiz on this.",
            "mode": "generate_quiz",
        },
    )
    assert follow.status_code == 200

    # List & get history
    hist = client.get("/api/v1/tutor/history", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()["data"]) == 1

    detail = client.get(f"/api/v1/tutor/history/{session_id}", headers=headers)
    assert detail.status_code == 200
    assert len(detail.json()["data"]["messages"]) == 4

    # Another student cannot view or delete this session
    assert (
        client.get(f"/api/v1/tutor/history/{session_id}", headers=test_env["student2_headers"]).status_code
        == 403
    )
    assert (
        client.delete(f"/api/v1/tutor/history/{session_id}", headers=test_env["student2_headers"]).status_code
        == 403
    )

    # Owner deletes session
    deleted = client.delete(f"/api/v1/tutor/history/{session_id}", headers=headers)
    assert deleted.status_code == 200


def test_dual_provider_primary_nvidia_and_failover_scenarios(test_env):
    from app.services.ai.base_provider import ProviderError

    client = test_env["client"]
    headers = test_env["student_headers"]
    nvidia = test_env["nvidia_provider"]
    gemini = test_env["gemini_provider"]

    # 1. NVIDIA responds successfully as PRIMARY
    r1 = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={"message": "Explain recursion cleanly.", "subject": "Computer Science"},
    )
    assert r1.status_code == 200
    d1 = r1.json()["data"]
    assert d1["provider"] == "nvidia"
    assert d1["fallback_used"] is False
    assert d1["fallback_notice"] is None
    session_id = d1["session_id"]

    # 2. NVIDIA API key is invalid -> Gemini automatically takes over & preserves conversation continuity
    nvidia.next_error = ProviderError("nvidia", "auth_error", "Invalid NVIDIA API key", 401)
    r2 = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={"session_id": session_id, "message": "Now show me a factorial trace."},
    )
    assert r2.status_code == 200
    d2 = r2.json()["data"]
    assert d2["provider"] == "gemini"
    assert d2["fallback_used"] is True
    assert "switched to Gemini" in d2["fallback_notice"]
    assert d2["session_id"] == session_id
    # Conversation continuity: Gemini received Turn 1 messages in history
    assert len(gemini.calls[-1].history) == 2
    assert "Explain recursion cleanly." in gemini.calls[-1].history[0]["content"]

    # 3. NVIDIA request times out -> Gemini takes over
    nvidia.next_error = ProviderError("nvidia", "timeout", "NVIDIA timed out", 504)
    r3 = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={"session_id": session_id, "message": "What is a base case?"},
    )
    assert r3.status_code == 200
    assert r3.json()["data"]["provider"] == "gemini"
    assert r3.json()["data"]["fallback_used"] is True

    # 4. NVIDIA rate limit reached -> Gemini takes over
    test_env["ai_router"].update_config(reset_circuit_breakers=True)
    nvidia.next_error = ProviderError("nvidia", "rate_limit", "NVIDIA 429 rate limit", 429)
    r4 = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={"session_id": session_id, "message": "Give a quick practice question."},
    )
    assert r4.status_code == 200
    assert r4.json()["data"]["provider"] == "gemini"

    # 5. Both providers fail -> friendly 503 error
    test_env["ai_router"].update_config(reset_circuit_breakers=True)
    nvidia.next_error = ProviderError("nvidia", "server_error", "NVIDIA 500", 500)
    gemini.next_error = ProviderError("gemini", "timeout", "Gemini timed out", 504)
    r5 = client.post(
        "/api/v1/tutor/chat",
        headers=headers,
        json={"session_id": session_id, "message": "Are you still there?"},
    )
    assert r5.status_code == 503
    assert "temporarily unavailable" in r5.json()["error"]["message"].lower()

    # Check status endpoint reflects unavailable
    st = client.get("/api/v1/tutor/status", headers=headers)
    assert st.status_code == 200
    assert st.json()["data"]["active_provider"] == "unavailable"


def test_multiple_students_independent_and_admin_ai_monitoring_rbac(test_env):
    client = test_env["client"]

    # Two students chat independently
    s1 = client.post(
        "/api/v1/tutor/chat",
        headers=test_env["student_headers"],
        json={"message": "Student 1 question about integrals"},
    )
    s2 = client.post(
        "/api/v1/tutor/chat",
        headers=test_env["student2_headers"],
        json={"message": "Student 2 question about optics"},
    )
    assert s1.status_code == 200 and s2.status_code == 200
    assert s1.json()["data"]["session_id"] != s2.json()["data"]["session_id"]

    # Unauthorized users cannot view monitoring or modify AI settings
    assert client.get("/api/v1/dashboard/admin/ai-monitoring", headers=test_env["student_headers"]).status_code == 403
    assert client.get("/api/v1/dashboard/admin/ai-monitoring", headers=test_env["teacher_headers"]).status_code == 403
    assert (
        client.patch(
            "/api/v1/dashboard/admin/ai-config",
            headers=test_env["teacher_headers"],
            json={"nvidia_model": "meta/llama-3.1-8b-instruct"},
        ).status_code
        == 403
    )

    # Admin can view monitoring (and API keys are never exposed) and update model config
    mon = client.get("/api/v1/dashboard/admin/ai-monitoring", headers=test_env["admin_headers"])
    assert mon.status_code == 200
    mon_text = str(mon.json())
    assert "demo-nvidia" not in mon_text
    assert "demo-gemini" not in mon_text
    assert mon.json()["data"]["total_requests"] >= 2

    upd = client.patch(
        "/api/v1/dashboard/admin/ai-config",
        headers=test_env["admin_headers"],
        json={"nvidia_model": "meta/llama-3.1-8b-instruct", "reset_circuit_breakers": True},
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["nvidia"]["model"] == "meta/llama-3.1-8b-instruct"
