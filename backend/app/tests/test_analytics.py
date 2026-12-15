"""Analytics, Weakness Detector, Question Generator, Roadmap & Dashboard tests."""


def test_analytics_minimum_threshold_and_weakness_detection(test_env):
    client = test_env["client"]
    db = test_env["db"]

    # Initially 0 evaluations -> insufficient data
    empty = client.get("/api/v1/analytics/student", headers=test_env["student_headers"])
    assert empty.status_code == 200
    assert empty.json()["data"]["has_sufficient_data"] is False

    # Seed 3 real evaluation records for student-1
    db.insert(
        "evaluation_results",
        [
            {
                "student_id": "student-1",
                "subject": "Mathematics",
                "topic": "Functions",
                "question_text": "Q1",
                "ai_total_marks": 9,
                "final_total_marks": 9,
                "maximum_marks": 10,
                "percentage": 90.0,
                "grade": "Outstanding",
                "missing_points": [],
                "incorrect_points": [],
            },
            {
                "student_id": "student-1",
                "subject": "Mathematics",
                "topic": "Integration",
                "question_text": "Q2",
                "ai_total_marks": 5,
                "final_total_marks": 5,
                "maximum_marks": 10,
                "percentage": 50.0,
                "grade": "Satisfactory",
                "missing_points": ["Missing +C constant"],
                "incorrect_points": [],
            },
            {
                "student_id": "student-1",
                "subject": "Mathematics",
                "topic": "Integration",
                "question_text": "Q3",
                "ai_total_marks": 5.5,
                "final_total_marks": 5.5,
                "maximum_marks": 10,
                "percentage": 55.0,
                "grade": "Satisfactory",
                "missing_points": ["Missing +C constant"],
                "incorrect_points": [],
            },
        ],
    )

    resp = client.get("/api/v1/analytics/student", headers=test_env["student_headers"])
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["has_sufficient_data"] is True
    assert "Integration" in data["weak_topics"]
    assert "Functions" in data["strong_topics"]
    assert "Missing +C constant" in data["repeated_mistakes"]

    # Student-2 cannot read student-1 analytics
    assert (
        client.get("/api/v1/analytics/student/student-1", headers=test_env["student2_headers"]).status_code
        == 403
    )
    # Authorized teacher CAN read student-1 analytics
    assert (
        client.get("/api/v1/analytics/student/student-1", headers=test_env["teacher_headers"]).status_code
        == 200
    )


def test_question_generator_and_roadmap_and_student_dashboard(test_env):
    client = test_env["client"]

    # Teacher generates validated 10-mark paper
    gen = client.post(
        "/api/v1/questions/generate",
        headers=test_env["teacher_headers"],
        json={
            "subject": "Computer Science",
            "grade": "Grade 10",
            "topics": ["Algorithms", "Loops"],
            "difficulty": "Medium",
            "num_questions": 2,
            "question_types": ["Short Answer"],
            "total_marks": 10,
            "duration_minutes": 60,
        },
    )
    assert gen.status_code == 201
    paper_id = gen.json()["data"]["id"]
    assert client.get(f"/api/v1/questions/papers/{paper_id}", headers=test_env["teacher_headers"]).status_code == 200

    # Student generates roadmap & updates task status
    rm = client.post(
        "/api/v1/roadmap/generate",
        headers=test_env["student_headers"],
        json={"goal": "Master Python Loops", "weekly_hours": 5.0},
    )
    assert rm.status_code == 201
    task_id = rm.json()["data"]["tasks"][0]["id"]

    upd = client.patch(
        f"/api/v1/roadmap/tasks/{task_id}",
        headers=test_env["student_headers"],
        json={"status": "completed"},
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["status"] == "completed"

    # Student dashboard aggregates real records
    dash = client.get("/api/v1/dashboard/student", headers=test_env["student_headers"])
    assert dash.status_code == 200
    assert dash.json()["data"]["completed_lessons"] == 13

    # Teacher classes & students endpoints (role-restricted)
    assert client.get("/api/v1/dashboard/teacher/classes", headers=test_env["student_headers"]).status_code == 403
    t_cls = client.get("/api/v1/dashboard/teacher/classes", headers=test_env["teacher_headers"])
    assert t_cls.status_code == 200
    assert len(t_cls.json()["data"]) == 1
    assert t_cls.json()["data"][0]["student_count"] == 1

    t_stu = client.get("/api/v1/dashboard/teacher/students", headers=test_env["teacher_headers"])
    assert t_stu.status_code == 200
    assert t_stu.json()["data"][0]["full_name"] == "Alex Morgan"


def test_admin_dashboard_endpoints_and_rbac(test_env):
    client = test_env["client"]

    # Non-admins (students and teachers) must receive 403 on all admin sub-endpoints
    admin_get_paths = [
        "/api/v1/dashboard/admin/users",
        "/api/v1/dashboard/admin/courses",
        "/api/v1/dashboard/admin/examinations",
        "/api/v1/dashboard/admin/analytics",
    ]
    for path in admin_get_paths:
        assert client.get(path, headers=test_env["student_headers"]).status_code == 403
        assert client.get(path, headers=test_env["teacher_headers"]).status_code == 403

    assert (
        client.post(
            "/api/v1/dashboard/admin/courses",
            headers=test_env["teacher_headers"],
            json={"title": "Physics"},
        ).status_code
        == 403
    )

    # Admin users directory
    users_resp = client.get("/api/v1/dashboard/admin/users", headers=test_env["admin_headers"])
    assert users_resp.status_code == 200
    assert users_resp.json()["data"]["total"] == 4

    # Admin courses & classes + create course
    courses_resp = client.get("/api/v1/dashboard/admin/courses", headers=test_env["admin_headers"])
    assert courses_resp.status_code == 200
    assert courses_resp.json()["data"]["total_courses"] == 1
    assert courses_resp.json()["data"]["classes"][0]["student_count"] == 1

    created = client.post(
        "/api/v1/dashboard/admin/courses",
        headers=test_env["admin_headers"],
        json={"title": "Physics", "academic_level": "Grade 11"},
    )
    assert created.status_code == 201
    assert created.json()["data"]["title"] == "Physics"

    # Admin examinations directory
    exams_resp = client.get("/api/v1/dashboard/admin/examinations", headers=test_env["admin_headers"])
    assert exams_resp.status_code == 200
    assert exams_resp.json()["data"]["total_examinations"] == 1
    assert exams_resp.json()["data"]["examinations"][0]["class_name"] == "CS 10A"

    # Admin platform analytics
    analytics_resp = client.get("/api/v1/dashboard/admin/analytics", headers=test_env["admin_headers"])
    assert analytics_resp.status_code == 200
    ad = analytics_resp.json()["data"]
    assert ad["account_distribution"]["students"] == 2
    assert ad["account_distribution"]["teachers"] == 1
    assert len(ad["platform_health"]) == 3
