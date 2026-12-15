"""Flagship AI Examination Evaluator, PDF/OCR, boundary, and teacher review tests."""

import fitz


def _make_sample_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def test_evaluate_typed_descriptive_answer(test_env):
    client = test_env["client"]
    resp = client.post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "Computer Science",
            "topic": "Algorithms",
            "question": "Explain why binary search is O(log n).",
            "maximum_marks": "10",
            "model_answer": "Sorted array halved each comparison; stops when low > high.",
            "marking_rubric": "Concept 4, Method 3, Completeness 3",
            "student_answer": "Binary search halves a sorted array on each step, yielding O(log n).",
        },
    )
    assert resp.status_code == 200
    payload = resp.json()["data"]
    assert payload["result"]["total_marks"] == 8.5
    assert payload["result"]["maximum_marks"] == 10.0
    assert payload["result"]["requires_teacher_review"] is True
    assert payload["evaluation_status"] == "provisional"


def test_evaluate_empty_answer_returns_zero_marks(test_env):
    client = test_env["client"]
    resp = client.post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "Mathematics",
            "topic": "Integration",
            "question": "Evaluate integral of 2x dx.",
            "maximum_marks": "5",
            "model_answer": "x^2 + C",
            "marking_rubric": "Antiderivative 4, Constant 1",
            "student_answer": "   ",
        },
    )
    assert resp.status_code == 200
    result = resp.json()["data"]["result"]
    assert result["total_marks"] == 0.0
    assert result["percentage"] == 0.0
    assert result["requires_teacher_review"] is True


def test_evaluate_rejects_marks_exceeding_maximum(test_env):
    test_env["gemini"].next_json = {
        "total_marks": 15,
        "maximum_marks": 10,
        "percentage": 150,
        "grade": "Excellent",
        "correct_points": [],
        "missing_points": [],
        "incorrect_points": [],
        "feedback": "Invalid over-score",
        "improvement_suggestions": [],
        "recommended_topics": [],
        "topic_performance": [],
        "marking_breakdown": [],
        "evaluation_confidence": "high",
        "requires_teacher_review": True,
    }
    resp = test_env["client"].post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "CS",
            "topic": "Algorithms",
            "question": "Explain binary search.",
            "maximum_marks": "10",
            "model_answer": "Halves sorted array.",
            "marking_rubric": "10 marks",
            "student_answer": "It halves the sorted array.",
        },
    )
    assert resp.status_code == 502


def test_evaluate_pdf_upload_and_invalid_file_rejection(test_env):
    client = test_env["client"]
    # Invalid extension
    bad = client.post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "CS",
            "topic": "Algorithms",
            "question": "Q",
            "maximum_marks": "10",
            "model_answer": "A",
            "marking_rubric": "R",
        },
        files={"file": ("script.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert bad.status_code == 400

    # Valid PDF with embedded text
    pdf_bytes = _make_sample_pdf_bytes("Binary search checks the midpoint of a sorted list.")
    ok = client.post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "CS",
            "topic": "Algorithms",
            "question": "Explain binary search.",
            "maximum_marks": "10",
            "model_answer": "Halves sorted array.",
            "marking_rubric": "10 marks",
        },
        files={"file": ("answer.pdf", pdf_bytes, "application/pdf")},
    )
    assert ok.status_code == 200
    assert "midpoint" in ok.json()["data"]["ocr"]["extracted_text"]


def test_teacher_review_workflow_and_permissions(test_env):
    client = test_env["client"]
    created = client.post(
        "/api/v1/exams/evaluate",
        headers=test_env["student_headers"],
        data={
            "subject": "CS",
            "topic": "Algorithms",
            "question": "Explain binary search.",
            "maximum_marks": "10",
            "model_answer": "Halves sorted array.",
            "marking_rubric": "10 marks",
            "student_answer": "Halves sorted array.",
        },
    )
    eval_id = created.json()["data"]["evaluation_id"]

    # Student cannot review
    r_student = client.patch(
        f"/api/v1/exams/results/{eval_id}/review",
        headers=test_env["student_headers"],
        json={
            "final_total_marks": 10,
            "final_feedback": "Self approved",
            "evaluation_status": "approved",
        },
    )
    assert r_student.status_code == 403

    # Authorized teacher approves & adjusts marks
    r_teacher = client.patch(
        f"/api/v1/exams/results/{eval_id}/review",
        headers=test_env["teacher_headers"],
        json={
            "final_total_marks": 9.0,
            "final_feedback": "Excellent clarity; minor edge case omitted.",
            "evaluation_status": "approved",
            "teacher_comments": "Reviewed and verified.",
        },
    )
    assert r_teacher.status_code == 200
    updated = r_teacher.json()["data"]
    assert updated["ai_total_marks"] == 8.5
    assert updated["final_total_marks"] == 9.0
    assert updated["evaluation_status"] == "approved"
