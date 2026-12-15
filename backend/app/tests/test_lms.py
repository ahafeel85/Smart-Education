"""End-to-end LMS workflow tests: catalog, enrollment, progress, notes, quizzes, certificates, authoring & RBAC."""

import copy
import pytest

from app.services.lms_seed_data import (
    INITIAL_CATEGORIES,
    INITIAL_COURSES,
    INITIAL_LESSONS,
    INITIAL_MODULES,
    INITIAL_QUIZ_QUESTIONS,
    INITIAL_QUIZZES,
    INITIAL_RESOURCES,
)


@pytest.fixture
def lms_env(test_env):
    db = test_env["db"]
    db.tables["course_categories"] = copy.deepcopy(INITIAL_CATEGORIES)
    db.tables["courses"] = copy.deepcopy(INITIAL_COURSES)
    db.tables["course_modules"] = copy.deepcopy(INITIAL_MODULES)
    db.tables["course_lessons"] = copy.deepcopy(INITIAL_LESSONS)
    db.tables["course_resources"] = copy.deepcopy(INITIAL_RESOURCES)
    db.tables["quizzes"] = copy.deepcopy(INITIAL_QUIZZES)
    db.tables["quiz_questions"] = copy.deepcopy(INITIAL_QUIZ_QUESTIONS)
    db.tables["course_enrollments"] = []
    db.tables["lesson_progress"] = []
    db.tables["lesson_notes"] = []
    db.tables["course_bookmarks"] = []
    db.tables["course_reviews"] = []
    db.tables["quiz_attempts"] = []
    db.tables["quiz_answers"] = []
    db.tables["course_certificates"] = []
    return test_env


def test_lms_catalog_discovery_search_and_filters(lms_env):
    client = lms_env["client"]
    headers = lms_env["student_headers"]

    cats = client.get("/api/v1/lms/categories")
    assert cats.status_code == 200
    assert len(cats.json()["data"]) == 10

    all_courses = client.get("/api/v1/lms/courses", headers=headers)
    assert all_courses.status_code == 200
    assert len(all_courses.json()["data"]) == 6

    py_search = client.get("/api/v1/lms/courses?search=Python", headers=headers)
    assert py_search.status_code == 200
    titles = [c["title"] for c in py_search.json()["data"]]
    assert "Python Programming for Beginners" in titles
    assert "Data Science with Python" in titles

    beginner = client.get("/api/v1/lms/courses?difficulty=Beginner", headers=headers)
    assert beginner.status_code == 200
    assert all(c["difficulty"] == "Beginner" for c in beginner.json()["data"])


def test_lms_enrollment_progress_notes_quiz_and_verifiable_certificate(lms_env):
    client = lms_env["client"]
    headers = lms_env["student_headers"]
    course_id = "20000000-0000-0000-0000-000000000001"  # Python Programming for Beginners

    # 1. Enroll
    enr = client.post(f"/api/v1/lms/courses/{course_id}/enroll", headers=headers)
    assert enr.status_code == 201
    assert enr.json()["data"]["progress_percentage"] == 0.0

    # 2. Certificate blocked before 100% completion
    early_cert = client.post(f"/api/v1/lms/courses/{course_id}/certificate", headers=headers)
    assert early_cert.status_code == 400

    # 3. Inspect full course curriculum & complete all 4 lessons
    detail = client.get(f"/api/v1/lms/courses/{course_id}", headers=headers)
    assert detail.status_code == 200
    lessons = [ls for m in detail.json()["data"]["modules"] for ls in m["lessons"]]
    assert len(lessons) == 4

    for ls in lessons:
        p = client.post(
            f"/api/v1/lms/lessons/{ls['id']}/progress",
            headers=headers,
            json={"course_id": course_id, "is_completed": True, "time_spent_seconds": 600},
        )
        assert p.status_code == 200

    # 4. Save lesson note & bookmark
    note = client.post(
        f"/api/v1/lms/lessons/{lessons[0]['id']}/notes",
        headers=headers,
        json={"course_id": course_id, "content": "Remember // is floor division."},
    )
    assert note.status_code == 200
    bm = client.post(
        f"/api/v1/lms/courses/{course_id}/bookmark",
        headers=headers,
        json={"lesson_id": lessons[0]["id"]},
    )
    assert bm.status_code == 200 and bm.json()["data"]["bookmarked"] is True

    # 5. Interactive quiz auto-grading
    quiz_id = "60000000-0000-0000-0000-000000000001"
    qz = client.get(f"/api/v1/lms/quizzes/{quiz_id}", headers=headers)
    assert qz.status_code == 200
    assert "correct_answer" not in str(qz.json()["data"]["questions"])

    attempt = client.post(
        f"/api/v1/lms/quizzes/{quiz_id}/attempt",
        headers=headers,
        json={
            "answers": {
                "70000000-0000-0000-0000-000000000001": "tuple",
                "70000000-0000-0000-0000-000000000002": "True",
                "70000000-0000-0000-0000-000000000003": "def",
            }
        },
    )
    assert attempt.status_code == 200
    assert attempt.json()["data"]["percentage"] == 100.0
    assert attempt.json()["data"]["passed"] is True

    # 6. Issue & publicly verify certificate after 100% completion
    cert = client.post(f"/api/v1/lms/courses/{course_id}/certificate", headers=headers)
    assert cert.status_code == 201
    cert_code = cert.json()["data"]["certificate_code"]
    assert cert_code.startswith("EDM-")

    verified = client.get(f"/api/v1/lms/certificates/verify/{cert_code}")
    assert verified.status_code == 200
    assert verified.json()["data"]["verified"] is True

    # 7. My Learning aggregates real enrollment, study time, quiz score & certificate
    my = client.get("/api/v1/lms/my-learning", headers=headers)
    assert my.status_code == 200
    assert my.json()["data"]["completed_count"] == 1
    assert len(my.json()["data"]["certificates"]) == 1


def test_teacher_authoring_and_admin_moderation_rbac(lms_env):
    client = lms_env["client"]

    # Student cannot create courses or moderate
    assert (
        client.post(
            "/api/v1/lms/teacher/courses",
            headers=lms_env["student_headers"],
            json={"title": "Blocked Course", "description": "Students cannot author courses."},
        ).status_code
        == 403
    )

    # Teacher creates course + module + lesson
    c = client.post(
        "/api/v1/lms/teacher/courses",
        headers=lms_env["teacher_headers"],
        json={
            "title": "Applied Linear Algebra",
            "description": "Vectors, matrices, eigenvalues, and transformations for ML.",
            "difficulty": "Intermediate",
            "is_published": True,
        },
    )
    assert c.status_code == 201
    course_id = c.json()["data"]["id"]

    mod = client.post(
        f"/api/v1/lms/teacher/courses/{course_id}/modules",
        headers=lms_env["teacher_headers"],
        json={"title": "Module 1: Vectors & Matrices", "sort_order": 1},
    )
    assert mod.status_code == 201
    module_id = mod.json()["data"]["id"]

    ls = client.post(
        f"/api/v1/lms/teacher/modules/{module_id}/lessons",
        headers=lms_env["teacher_headers"],
        json={
            "course_id": course_id,
            "title": "Dot Products & Norms",
            "content_markdown": "The dot product measures directional similarity between vectors.",
            "duration_minutes": 20,
        },
    )
    assert ls.status_code == 201

    # Teacher cannot moderate/feature courses (admin-only)
    assert (
        client.patch(
            f"/api/v1/lms/admin/courses/{course_id}/moderate",
            headers=lms_env["teacher_headers"],
            json={"approval_status": "approved", "is_featured": True},
        ).status_code
        == 403
    )

    # Admin approves & features course
    adm = client.patch(
        f"/api/v1/lms/admin/courses/{course_id}/moderate",
        headers=lms_env["admin_headers"],
        json={"approval_status": "approved", "is_featured": True, "is_published": True},
    )
    assert adm.status_code == 200
    assert adm.json()["data"]["approval_status"] == "approved"
    assert adm.json()["data"]["is_featured"] is True
