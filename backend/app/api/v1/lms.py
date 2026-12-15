"""LMS API endpoints: Catalog, Enrollment, Learning Player, Quizzes, Certificates, Authoring & Moderation."""

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import get_current_user, rate_limiter, require_roles
from app.schemas.lms import (
    AdminCourseModeration,
    BookmarkRequest,
    CourseReviewRequest,
    LessonNoteRequest,
    LessonProgressRequest,
    QuizSubmitRequest,
    TeacherCourseCreate,
    TeacherCourseUpdate,
    TeacherLessonCreate,
    TeacherModuleCreate,
    TeacherQuizCreate,
)
from app.services.lms_service import LMSService, get_lms_service
from app.utils.response_formatter import success_response

router = APIRouter(prefix="/lms", tags=["LMS Courses"], dependencies=[Depends(rate_limiter)])


@router.get("/categories")
def list_categories(lms: LMSService = Depends(get_lms_service)) -> Dict[str, Any]:
    return success_response(lms.list_categories())


@router.get("/courses")
def list_courses(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    sort: str = Query(default="featured"),
    featured: bool = Query(default=False),
    enrolled: bool = Query(default=False),
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.list_courses(
            search=search,
            category_id=category_id,
            difficulty=difficulty,
            sort=sort,
            featured_only=featured,
            enrolled_only=enrolled,
            student_id=current_user["id"],
            include_unpublished=current_user["role"] == "admin",
        )
    )


@router.get("/courses/{course_id}")
def get_course_detail(
    course_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.get_course_detail(course_id, student_id=current_user["id"]))


@router.post("/courses/{course_id}/enroll", status_code=status.HTTP_201_CREATED)
def enroll_course(
    course_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.enroll_student(course_id, current_user["id"]),
        message="Enrolled in course successfully.",
    )


@router.get("/my-learning")
def get_my_learning(
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.get_my_learning(current_user["id"]))


@router.post("/lessons/{lesson_id}/progress")
def save_lesson_progress(
    lesson_id: str,
    payload: LessonProgressRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.update_lesson_progress(lesson_id, current_user["id"], payload),
        message="Lesson progress saved.",
    )


@router.post("/lessons/{lesson_id}/notes")
def save_lesson_note(
    lesson_id: str,
    payload: LessonNoteRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.save_lesson_note(lesson_id, current_user["id"], payload),
        message="Lesson note saved.",
    )


@router.post("/courses/{course_id}/bookmark")
def toggle_bookmark(
    course_id: str,
    payload: BookmarkRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.toggle_bookmark(course_id, payload.lesson_id, current_user["id"])
    )


@router.post("/courses/{course_id}/reviews")
def submit_review(
    course_id: str,
    payload: CourseReviewRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.submit_review(course_id, current_user["id"], payload),
        message="Course review submitted.",
    )


@router.get("/quizzes/{quiz_id}")
def get_quiz(
    quiz_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.get_quiz(quiz_id, student_id=current_user["id"]))


@router.post("/quizzes/{quiz_id}/attempt")
def submit_quiz_attempt(
    quiz_id: str,
    payload: QuizSubmitRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.submit_quiz_attempt(quiz_id, current_user["id"], payload),
        message="Quiz graded.",
    )


@router.post("/courses/{course_id}/certificate", status_code=status.HTTP_201_CREATED)
def issue_certificate(
    course_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.issue_certificate(course_id, current_user),
        message="Certificate issued.",
    )


@router.get("/certificates/verify/{certificate_code}")
def verify_certificate(
    certificate_code: str,
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.verify_certificate(certificate_code))


# ---------------- Teacher Authoring ----------------
@router.post("/teacher/courses", status_code=status.HTTP_201_CREATED)
def teacher_create_course(
    payload: TeacherCourseCreate,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.create_course(payload, current_user),
        message="Course created.",
    )


@router.patch("/teacher/courses/{course_id}")
def teacher_update_course(
    course_id: str,
    payload: TeacherCourseUpdate,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.update_course(course_id, payload, current_user),
        message="Course updated.",
    )


@router.delete("/teacher/courses/{course_id}")
def teacher_delete_course(
    course_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.delete_course(course_id, current_user))


@router.post("/teacher/courses/{course_id}/modules", status_code=status.HTTP_201_CREATED)
def teacher_create_module(
    course_id: str,
    payload: TeacherModuleCreate,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.create_module(course_id, payload, current_user))


@router.post("/teacher/modules/{module_id}/lessons", status_code=status.HTTP_201_CREATED)
def teacher_create_lesson(
    module_id: str,
    payload: TeacherLessonCreate,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.create_lesson(module_id, payload, current_user))


@router.post("/teacher/courses/{course_id}/quizzes", status_code=status.HTTP_201_CREATED)
def teacher_create_quiz(
    course_id: str,
    payload: TeacherQuizCreate,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(lms.create_quiz(course_id, payload, current_user))


# ---------------- Admin Moderation ----------------
@router.patch("/admin/courses/{course_id}/moderate")
def admin_moderate_course(
    course_id: str,
    payload: AdminCourseModeration,
    _current_user: Dict[str, Any] = Depends(require_roles("admin")),
    lms: LMSService = Depends(get_lms_service),
) -> Dict[str, Any]:
    return success_response(
        lms.moderate_course(course_id, payload),
        message="Course moderation status updated.",
    )
