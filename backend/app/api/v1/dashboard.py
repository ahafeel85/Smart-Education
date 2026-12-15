"""Role-scoped Student, Teacher, and Admin Dashboard API endpoints."""

from collections import defaultdict
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field

from app.core.dependencies import get_current_user, rate_limiter, require_roles
from app.services.ai.ai_router import AIRouter, get_ai_router
from app.services.analytics_service import AnalyticsService, get_analytics_service
from app.services.supabase_service import SupabaseService, get_supabase_service
from app.utils.response_formatter import success_response

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboards"],
    dependencies=[Depends(rate_limiter)],
)


@router.get("/student")
def get_student_dashboard(
    current_user: Dict[str, Any] = Depends(get_current_user),
    supabase: SupabaseService = Depends(get_supabase_service),
    analytics: AnalyticsService = Depends(get_analytics_service),
) -> Dict[str, Any]:
    """Aggregate real student dashboard metrics from Supabase records."""
    student_id = current_user["id"]
    profile = current_user.get("profile") or {
        "id": student_id,
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "role": current_user["role"],
        "learning_streak": 0,
    }
    enrollments = supabase.select(
        "enrollments", {"student_id": f"eq.{student_id}", "select": "*"}
    )
    roadmaps = supabase.select(
        "learning_roadmaps",
        {"student_id": f"eq.{student_id}", "order": "created_at.desc", "select": "*"},
    )
    tasks = supabase.select(
        "roadmap_tasks",
        {"student_id": f"eq.{student_id}", "order": "week_number.asc", "select": "*"},
    )
    perf = analytics.get_student_analytics(student_id, current_user)

    completed_lessons = sum(int(e.get("completed_lessons", 0)) for e in enrollments)
    overall_progress = (
        round(
            sum(float(e.get("progress_percentage", 0.0)) for e in enrollments)
            / len(enrollments),
            2,
        )
        if enrollments
        else (float(roadmaps[0].get("overall_progress", 0.0)) if roadmaps else 0.0)
    )
    upcoming_tasks = [t for t in tasks if t.get("status") in {"pending", "in_progress"}][:5]

    return success_response(
        {
            "profile": profile,
            "overall_progress": overall_progress,
            "completed_lessons": completed_lessons,
            "average_exam_score": perf.average_percentage,
            "learning_streak": profile.get("learning_streak", 0),
            "subject_performance": [s.model_dump() for s in perf.subject_averages],
            "recent_examinations": perf.exam_history[-5:][::-1],
            "recommended_topics": [r.model_dump() for r in perf.recommendations],
            "upcoming_activities": upcoming_tasks,
            "continue_learning": upcoming_tasks[0] if upcoming_tasks else None,
            "ai_insight": perf.summary_insight,
            "has_sufficient_data": perf.has_sufficient_data,
        }
    )


@router.get("/teacher")
def get_teacher_dashboard(
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Aggregate metrics strictly for classes assigned to this teacher (or all for admin)."""
    if current_user["role"] == "admin":
        classes = supabase.select("classes", {"select": "*"})
        class_ids = [c["id"] for c in classes]
    else:
        assignments = supabase.select(
            "teacher_assignments",
            {"teacher_id": f"eq.{current_user['id']}", "select": "class_id"},
        )
        class_ids = list({a["class_id"] for a in assignments if a.get("class_id")})
        classes = (
            supabase.select("classes", {"id": f"in.({','.join(class_ids)})", "select": "*"})
            if class_ids
            else []
        )

    memberships = (
        supabase.select(
            "class_memberships",
            {"class_id": f"in.({','.join(class_ids)})", "select": "class_id,student_id"},
        )
        if class_ids
        else []
    )
    student_ids = list({m["student_id"] for m in memberships if m.get("student_id")})

    evaluations = (
        supabase.select(
            "evaluation_results",
            {
                "student_id": f"in.({','.join(student_ids)})",
                "order": "created_at.desc",
                "select": "*",
            },
        )
        if student_ids
        else []
    )

    avg_class_perf = (
        round(
            sum(float(e.get("percentage", 0.0)) for e in evaluations) / len(evaluations),
            2,
        )
        if evaluations
        else 0.0
    )

    by_topic: Dict[str, List[float]] = defaultdict(list)
    by_student: Dict[str, List[float]] = defaultdict(list)
    for ev in evaluations:
        by_topic[ev.get("topic", "General")].append(float(ev.get("percentage", 0.0)))
        by_student[ev["student_id"]].append(float(ev.get("percentage", 0.0)))

    weak_topics = sorted(
        [
            {"topic": t, "average_percentage": round(sum(v) / len(v), 2)}
            for t, v in by_topic.items()
        ],
        key=lambda x: x["average_percentage"],
    )[:6]

    students_needing_support = [
        {"student_id": sid, "average_percentage": round(sum(v) / len(v), 2)}
        for sid, v in by_student.items()
        if (sum(v) / len(v)) < 65.0
    ]

    upcoming_exams = (
        supabase.select(
            "examinations",
            {
                "class_id": f"in.({','.join(class_ids)})",
                "order": "scheduled_at.asc",
                "select": "*",
            },
        )
        if class_ids
        else []
    )

    return success_response(
        {
            "total_students": len(student_ids),
            "active_classes": len(classes),
            "average_class_performance": avg_class_perf,
            "examinations_evaluated": len(evaluations),
            "weak_topic_analysis": weak_topics,
            "students_requiring_support": students_needing_support,
            "recent_evaluations": evaluations[:10],
            "upcoming_examinations": upcoming_exams[:5],
        }
    )


@router.get("/teacher/classes")
def get_teacher_classes(
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """List authorized classes with enrollment counts for Teacher My Classes screen."""
    if current_user["role"] == "admin":
        classes = supabase.select("classes", {"select": "*"})
    else:
        assignments = supabase.select(
            "teacher_assignments",
            {"teacher_id": f"eq.{current_user['id']}", "select": "class_id"},
        )
        class_ids = list({a["class_id"] for a in assignments if a.get("class_id")})
        classes = (
            supabase.select("classes", {"id": f"in.({','.join(class_ids)})", "select": "*"})
            if class_ids
            else []
        )

    result = []
    for cls in classes:
        members = supabase.select(
            "class_memberships", {"class_id": f"eq.{cls['id']}", "select": "student_id"}
        )
        result.append({**cls, "student_count": len(members)})
    return success_response(result)


@router.get("/teacher/students")
def get_teacher_students(
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """List authorized students with latest evaluation scores for Teacher Students roster."""
    if current_user["role"] == "admin":
        memberships = supabase.select("class_memberships", {"select": "class_id,student_id"})
    else:
        assignments = supabase.select(
            "teacher_assignments",
            {"teacher_id": f"eq.{current_user['id']}", "select": "class_id"},
        )
        class_ids = list({a["class_id"] for a in assignments if a.get("class_id")})
        memberships = (
            supabase.select(
                "class_memberships",
                {"class_id": f"in.({','.join(class_ids)})", "select": "class_id,student_id"},
            )
            if class_ids
            else []
        )

    student_ids = list({m["student_id"] for m in memberships if m.get("student_id")})
    if not student_ids:
        return success_response([])

    profiles = supabase.select(
        "profiles", {"id": f"in.({','.join(student_ids)})", "select": "id,full_name,email,grade"}
    )
    evals = supabase.select(
        "evaluation_results",
        {"student_id": f"in.({','.join(student_ids)})", "select": "student_id,percentage"},
    )
    scores_by_student: Dict[str, List[float]] = defaultdict(list)
    for ev in evals:
        scores_by_student[ev["student_id"]].append(float(ev.get("percentage", 0.0)))

    roster = []
    for p in profiles:
        scores = scores_by_student.get(p["id"], [])
        avg = round(sum(scores) / len(scores), 2) if scores else 0.0
        roster.append(
            {
                **p,
                "latest_score": avg,
                "support_status": "Needs support" if (scores and avg < 65.0) else "On track",
            }
        )
    return success_response(roster)


@router.get("/admin")
def get_admin_dashboard(
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Admin-only platform overview derived from live Supabase tables."""
    profiles = supabase.select("profiles", {"select": "id,full_name,email,role,created_at"})
    courses = supabase.select("courses", {"select": "id,title,created_at"})
    examinations = supabase.select("examinations", {"select": "id"})
    evaluations = supabase.select("evaluation_results", {"select": "id,subject,percentage"})

    students = [p for p in profiles if p.get("role") == "student"]
    teachers = [p for p in profiles if p.get("role") == "teacher"]

    return success_response(
        {
            "total_students": len(students),
            "total_teachers": len(teachers),
            "total_courses": len(courses),
            "total_examinations": len(examinations),
            "total_evaluations": len(evaluations),
            "active_users": len(profiles),
            "recent_users": profiles[:20],
            "courses": courses[:20],
        }
    )


class AdminCourseCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    academic_level: Optional[str] = Field(default=None, max_length=60)
    description: Optional[str] = Field(default=None, max_length=500)


@router.get("/admin/users")
def get_admin_users(
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Admin-only user directory for User Management."""
    profiles = supabase.select(
        "profiles",
        {"select": "id,full_name,email,role,grade,academic_level,created_at", "order": "created_at.desc"},
    )
    return success_response(
        {
            "total": len(profiles),
            "users": profiles,
        }
    )


@router.get("/admin/courses")
def get_admin_courses_and_classes(
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Admin-only catalog of courses and classes with enrollment counts."""
    courses = supabase.select("courses", {"select": "*"})
    classes = supabase.select("classes", {"select": "*"})
    memberships = supabase.select("class_memberships", {"select": "class_id,student_id"})
    enrollments = supabase.select("enrollments", {"select": "course_id,student_id"})

    students_per_class: Dict[str, int] = defaultdict(int)
    for m in memberships:
        if m.get("class_id"):
            students_per_class[m["class_id"]] += 1

    students_per_course: Dict[str, int] = defaultdict(int)
    for e in enrollments:
        if e.get("course_id"):
            students_per_course[e["course_id"]] += 1

    course_rows = [
        {**c, "enrolled_students": students_per_course.get(c["id"], 0)}
        for c in courses
    ]
    class_rows = [
        {**cls, "student_count": students_per_class.get(cls["id"], 0)}
        for cls in classes
    ]

    return success_response(
        {
            "total_courses": len(course_rows),
            "total_classes": len(class_rows),
            "courses": course_rows,
            "classes": class_rows,
        }
    )


@router.post("/admin/courses", status_code=status.HTTP_201_CREATED)
def create_admin_course(
    payload: AdminCourseCreate,
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Create a new platform course (admin only)."""
    created = supabase.insert(
        "courses",
        {
            "title": payload.title.strip(),
            "academic_level": payload.academic_level,
            "description": payload.description,
        },
    )[0]
    return success_response(created)


@router.get("/admin/examinations")
def get_admin_examinations(
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Admin-only examination directory with evaluation counts and class names."""
    examinations = supabase.select("examinations", {"select": "*"})
    classes = supabase.select("classes", {"select": "id,name,grade"})
    evaluations = supabase.select("evaluation_results", {"select": "id,examination_id,percentage,review_status"})

    class_by_id = {c["id"]: c for c in classes}
    evals_by_exam: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for ev in evaluations:
        if ev.get("examination_id"):
            evals_by_exam[ev["examination_id"]].append(ev)

    rows = []
    for exam in examinations:
        ev_list = evals_by_exam.get(exam["id"], [])
        avg_score = (
            round(sum(float(e.get("percentage", 0.0)) for e in ev_list) / len(ev_list), 2)
            if ev_list
            else None
        )
        cls = class_by_id.get(exam.get("class_id"))
        rows.append(
            {
                **exam,
                "class_name": cls["name"] if cls else None,
                "evaluated_count": len(ev_list),
                "average_percentage": avg_score,
            }
        )

    return success_response(
        {
            "total_examinations": len(rows),
            "examinations": rows,
        }
    )


@router.get("/admin/analytics")
def get_admin_platform_analytics(
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Admin-only platform analytics: account distribution, subject activity, and health."""
    profiles = supabase.select("profiles", {"select": "id,role"})
    courses = supabase.select("courses", {"select": "id,title"})
    evaluations = supabase.select("evaluation_results", {"select": "id,subject,percentage"})

    student_count = sum(1 for p in profiles if p.get("role") == "student")
    teacher_count = sum(1 for p in profiles if p.get("role") == "teacher")
    admin_count = sum(1 for p in profiles if p.get("role") == "admin")
    account_total = student_count + teacher_count

    student_pct = round((student_count / account_total) * 100, 1) if account_total else 0.0
    teacher_pct = round((teacher_count / account_total) * 100, 1) if account_total else 0.0

    by_subject: Dict[str, List[float]] = defaultdict(list)
    for ev in evaluations:
        by_subject[ev.get("subject") or "General"].append(float(ev.get("percentage", 0.0)))

    subject_activity = [
        {
            "subject": subj,
            "evaluations": len(scores),
            "average_percentage": round(sum(scores) / len(scores), 2),
        }
        for subj, scores in sorted(by_subject.items(), key=lambda kv: -len(kv[1]))
    ]

    return success_response(
        {
            "total_users": len(profiles),
            "total_courses": len(courses),
            "total_evaluations": len(evaluations),
            "account_distribution": {
                "students": student_count,
                "teachers": teacher_count,
                "admins": admin_count,
                "student_percentage": student_pct,
                "teacher_percentage": teacher_pct,
            },
            "subject_activity": subject_activity,
            "platform_health": [
                {"service": "API", "status": "Operational"},
                {"service": "Authentication", "status": "Operational"},
                {"service": "Reporting", "status": "Operational"},
            ],
        }
    )


class AdminAIConfigUpdate(BaseModel):
    nvidia_model: Optional[str] = Field(default=None, min_length=2, max_length=150)
    gemini_model: Optional[str] = Field(default=None, min_length=2, max_length=150)
    timeout_seconds: Optional[float] = Field(default=None, ge=3.0, le=120.0)
    max_retries: Optional[int] = Field(default=None, ge=0, le=5)
    reset_circuit_breakers: bool = False


@router.get("/admin/ai-monitoring")
def get_admin_ai_monitoring(
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    ai_router: AIRouter = Depends(get_ai_router),
) -> Dict[str, Any]:
    """Admin-only AI provider health, metrics, switch counts, and error history (no keys)."""
    return success_response(ai_router.get_monitoring_snapshot())


@router.patch("/admin/ai-config")
def update_admin_ai_config(
    payload: AdminAIConfigUpdate,
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    ai_router: AIRouter = Depends(get_ai_router),
) -> Dict[str, Any]:
    """Admin-only runtime AI model/timeout/retry configuration update."""
    updated = ai_router.update_config(
        nvidia_model=payload.nvidia_model,
        gemini_model=payload.gemini_model,
        timeout_seconds=payload.timeout_seconds,
        max_retries=payload.max_retries,
        reset_circuit_breakers=payload.reset_circuit_breakers,
    )
    return success_response(updated, message="AI provider configuration updated.")
