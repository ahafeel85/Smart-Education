"""LMS business logic backed by Supabase tables (catalog, player, progress, quizzes, certificates, authoring)."""

import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import Depends

from app.core.exceptions import AuthorizationError, EduMindException, NotFoundError
from app.schemas.lms import (
    AdminCourseModeration,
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
from app.services.supabase_service import SupabaseService, get_supabase_service


def _slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return f"{base}-{uuid.uuid4().hex[:6]}"


class LMSService:
    def __init__(self, supabase: SupabaseService) -> None:
        self.supabase = supabase

    # ---------------- Catalog & Discovery ----------------
    def list_categories(self) -> List[Dict[str, Any]]:
        cats = self.supabase.select("course_categories", {"order": "display_order.asc", "select": "*"})
        return sorted(cats, key=lambda c: c.get("display_order", 0))

    def list_courses(
        self,
        search: Optional[str] = None,
        category_id: Optional[str] = None,
        difficulty: Optional[str] = None,
        sort: str = "featured",
        featured_only: bool = False,
        enrolled_only: bool = False,
        student_id: Optional[str] = None,
        include_unpublished: bool = False,
    ) -> List[Dict[str, Any]]:
        courses = self.supabase.select("courses", {"select": "*"})
        categories = {c["id"]: c for c in self.supabase.select("course_categories", {"select": "*"})}
        enrollments_by_course: Dict[str, Dict[str, Any]] = {}
        if student_id:
            for enr in self.supabase.select(
                "course_enrollments", {"student_id": f"eq.{student_id}", "select": "*"}
            ):
                enrollments_by_course[enr["course_id"]] = enr

        all_enrollments = self.supabase.select("course_enrollments", {"select": "course_id"})
        enrollment_counts: Dict[str, int] = {}
        for row in all_enrollments:
            cid = row.get("course_id")
            if cid:
                enrollment_counts[cid] = enrollment_counts.get(cid, 0) + 1

        all_modules = self.supabase.select("course_modules", {"select": "id,course_id"})
        module_counts: Dict[str, int] = {}
        for m in all_modules:
            cid = m.get("course_id")
            if cid:
                module_counts[cid] = module_counts.get(cid, 0) + 1

        all_lessons = self.supabase.select("course_lessons", {"select": "id,course_id"})
        lesson_counts: Dict[str, int] = {}
        for ls in all_lessons:
            cid = ls.get("course_id")
            if cid:
                lesson_counts[cid] = lesson_counts.get(cid, 0) + 1

        results: List[Dict[str, Any]] = []
        q = (search or "").strip().lower()
        for c in courses:
            if not include_unpublished:
                if c.get("is_published") is False or c.get("approval_status") in {"rejected", "archived"}:
                    continue
            if category_id and c.get("category_id") != category_id:
                continue
            if difficulty and c.get("difficulty") != difficulty:
                continue
            if featured_only and not c.get("is_featured"):
                continue
            enr = enrollments_by_course.get(c["id"])
            if enrolled_only and not enr:
                continue
            if q:
                haystack = f"{c.get('title', '')} {c.get('description', '')} {c.get('instructor_name', '')}".lower()
                if q not in haystack:
                    continue

            cat = categories.get(c.get("category_id"))
            results.append(
                {
                    **c,
                    "category_name": cat["name"] if cat else c.get("category_name", "General"),
                    "category_icon": cat.get("icon", "✦") if cat else "✦",
                    "module_count": module_counts.get(c["id"], 0),
                    "lesson_count": lesson_counts.get(c["id"], c.get("total_lessons", 0)),
                    "enrollment_count": enrollment_counts.get(c["id"], 0),
                    "is_enrolled": Boolean(enr),
                    "student_progress": float(enr.get("progress_percentage", 0.0)) if enr else 0.0,
                    "student_status": enr.get("status") if enr else None,
                    "last_visited_lesson_id": enr.get("last_visited_lesson_id") if enr else None,
                }
            )

        if sort == "newest":
            results.sort(key=lambda x: str(x.get("created_at", "")), reverse=True)
        elif sort == "popular":
            results.sort(key=lambda x: x.get("enrollment_count", 0), reverse=True)
        elif sort == "rating":
            results.sort(key=lambda x: float(x.get("rating_avg", 0.0)), reverse=True)
        else:
            results.sort(key=lambda x: (not bool(x.get("is_featured")), x.get("title", "")))
        return results

    def get_course_detail(self, course_id: str, student_id: Optional[str] = None) -> Dict[str, Any]:
        rows = self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "*"})
        if not rows:
            raise NotFoundError(f"Course '{course_id}' not found.")
        course = rows[0]

        modules = sorted(
            self.supabase.select("course_modules", {"course_id": f"eq.{course_id}", "select": "*"}),
            key=lambda m: m.get("sort_order", 0),
        )
        lessons = sorted(
            self.supabase.select("course_lessons", {"course_id": f"eq.{course_id}", "select": "*"}),
            key=lambda l: l.get("sort_order", 0),
        )
        resources = self.supabase.select("course_resources", {"course_id": f"eq.{course_id}", "select": "*"})
        quizzes = self.supabase.select("quizzes", {"course_id": f"eq.{course_id}", "select": "*"})
        reviews = self.supabase.select("course_reviews", {"course_id": f"eq.{course_id}", "select": "*"})
        enrollments = self.supabase.select("course_enrollments", {"course_id": f"eq.{course_id}", "select": "id,student_id"})

        enrollment = None
        completed_ids = set()
        notes_by_lesson: Dict[str, str] = {}
        bookmarked_lessons = set()
        certificate = None

        if student_id:
            enr_rows = self.supabase.select(
                "course_enrollments",
                {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            enrollment = enr_rows[0] if enr_rows else None

            prog_rows = self.supabase.select(
                "lesson_progress",
                {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            completed_ids = {p["lesson_id"] for p in prog_rows if p.get("is_completed")}

            note_rows = self.supabase.select(
                "lesson_notes",
                {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            notes_by_lesson = {n["lesson_id"]: n["content"] for n in note_rows}

            bm_rows = self.supabase.select(
                "course_bookmarks",
                {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            bookmarked_lessons = {b.get("lesson_id") for b in bm_rows if b.get("lesson_id")}

            cert_rows = self.supabase.select(
                "course_certificates",
                {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            certificate = cert_rows[0] if cert_rows else None

        lessons_by_module: Dict[str, List[Dict[str, Any]]] = {}
        for ls in lessons:
            enriched = {
                **ls,
                "is_completed": ls["id"] in completed_ids,
                "student_note": notes_by_lesson.get(ls["id"], ""),
                "is_bookmarked": ls["id"] in bookmarked_lessons,
            }
            lessons_by_module.setdefault(ls["module_id"], []).append(enriched)

        structured_modules = [
            {**m, "lessons": lessons_by_module.get(m["id"], [])}
            for m in modules
        ]

        return {
            **course,
            "enrollment_count": len(enrollments),
            "module_count": len(modules),
            "lesson_count": len(lessons),
            "modules": structured_modules,
            "resources": resources,
            "quizzes": quizzes,
            "reviews": reviews,
            "enrollment": enrollment,
            "is_enrolled": Boolean(enrollment),
            "completed_lesson_ids": list(completed_ids),
            "certificate": certificate,
        }

    # ---------------- Enrollment, Progress, Notes, Bookmarks, Reviews ----------------
    def enroll_student(self, course_id: str, student_id: str) -> Dict[str, Any]:
        courses = self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "id,title"})
        if not courses:
            raise NotFoundError(f"Course '{course_id}' not found.")
        existing = self.supabase.select(
            "course_enrollments",
            {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
        )
        if existing:
            return existing[0]

        lessons = sorted(
            self.supabase.select("course_lessons", {"course_id": f"eq.{course_id}", "select": "id,sort_order"}),
            key=lambda l: l.get("sort_order", 0),
        )
        first_lesson_id = lessons[0]["id"] if lessons else None
        created = self.supabase.insert(
            "course_enrollments",
            {
                "course_id": course_id,
                "student_id": student_id,
                "progress_percentage": 0.0,
                "completed_lessons": 0,
                "last_visited_lesson_id": first_lesson_id,
                "status": "in_progress",
            },
        )[0]
        return created

    def update_lesson_progress(
        self, lesson_id: str, student_id: str, payload: LessonProgressRequest
    ) -> Dict[str, Any]:
        # Ensure enrolled
        self.enroll_student(payload.course_id, student_id)

        existing = self.supabase.select(
            "lesson_progress",
            {"student_id": f"eq.{student_id}", "lesson_id": f"eq.{lesson_id}", "select": "*"},
        )
        now = datetime.now(timezone.utc).isoformat()
        if existing:
            prev_time = int(existing[0].get("time_spent_seconds", 0))
            self.supabase.update(
                "lesson_progress",
                {"id": f"eq.{existing[0]['id']}"},
                {
                    "is_completed": payload.is_completed,
                    "time_spent_seconds": prev_time + payload.time_spent_seconds,
                    "completed_at": now if payload.is_completed else None,
                    "last_visited_at": now,
                },
            )
        else:
            self.supabase.insert(
                "lesson_progress",
                {
                    "student_id": student_id,
                    "course_id": payload.course_id,
                    "lesson_id": lesson_id,
                    "is_completed": payload.is_completed,
                    "time_spent_seconds": payload.time_spent_seconds,
                    "completed_at": now if payload.is_completed else None,
                    "last_visited_at": now,
                },
            )

        # Recompute course enrollment progress
        all_lessons = self.supabase.select(
            "course_lessons", {"course_id": f"eq.{payload.course_id}", "select": "id"}
        )
        completed_rows = [
            p
            for p in self.supabase.select(
                "lesson_progress",
                {"course_id": f"eq.{payload.course_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            if p.get("is_completed")
        ]
        total = max(1, len(all_lessons))
        completed_count = len(completed_rows)
        pct = min(100.0, round((completed_count / total) * 100.0, 2))
        status_val = "completed" if completed_count >= len(all_lessons) and len(all_lessons) > 0 else "in_progress"

        enr = self.supabase.update(
            "course_enrollments",
            {"course_id": f"eq.{payload.course_id}", "student_id": f"eq.{student_id}"},
            {
                "completed_lessons": completed_count,
                "progress_percentage": pct,
                "last_visited_lesson_id": lesson_id,
                "status": status_val,
                "completed_at": now if status_val == "completed" else None,
            },
        )[0]
        return {
            "lesson_id": lesson_id,
            "is_completed": payload.is_completed,
            "enrollment": enr,
        }

    def save_lesson_note(
        self, lesson_id: str, student_id: str, payload: LessonNoteRequest
    ) -> Dict[str, Any]:
        existing = self.supabase.select(
            "lesson_notes",
            {"student_id": f"eq.{student_id}", "lesson_id": f"eq.{lesson_id}", "select": "*"},
        )
        if existing:
            return self.supabase.update(
                "lesson_notes",
                {"id": f"eq.{existing[0]['id']}"},
                {"content": payload.content.strip()},
            )[0]
        return self.supabase.insert(
            "lesson_notes",
            {
                "student_id": student_id,
                "course_id": payload.course_id,
                "lesson_id": lesson_id,
                "content": payload.content.strip(),
            },
        )[0]

    def toggle_bookmark(
        self, course_id: str, lesson_id: Optional[str], student_id: str
    ) -> Dict[str, Any]:
        filters = {"student_id": f"eq.{student_id}", "course_id": f"eq.{course_id}"}
        if lesson_id:
            filters["lesson_id"] = f"eq.{lesson_id}"
        existing = self.supabase.select("course_bookmarks", {**filters, "select": "*"})
        if existing:
            self.supabase.delete("course_bookmarks", {"id": f"eq.{existing[0]['id']}"})
            return {"bookmarked": False}
        self.supabase.insert(
            "course_bookmarks",
            {"student_id": student_id, "course_id": course_id, "lesson_id": lesson_id},
        )
        return {"bookmarked": True}

    def submit_review(
        self, course_id: str, student_id: str, payload: CourseReviewRequest
    ) -> Dict[str, Any]:
        existing = self.supabase.select(
            "course_reviews",
            {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
        )
        if existing:
            review = self.supabase.update(
                "course_reviews",
                {"id": f"eq.{existing[0]['id']}"},
                {"rating": payload.rating, "comment": payload.comment},
            )[0]
        else:
            review = self.supabase.insert(
                "course_reviews",
                {
                    "course_id": course_id,
                    "student_id": student_id,
                    "rating": payload.rating,
                    "comment": payload.comment,
                },
            )[0]

        all_reviews = self.supabase.select(
            "course_reviews", {"course_id": f"eq.{course_id}", "select": "rating"}
        )
        avg = round(sum(r["rating"] for r in all_reviews) / len(all_reviews), 2) if all_reviews else 0.0
        self.supabase.update(
            "courses",
            {"id": f"eq.{course_id}"},
            {"rating_avg": avg, "review_count": len(all_reviews)},
        )
        return review

    def get_my_learning(self, student_id: str) -> Dict[str, Any]:
        enrolled = self.list_courses(enrolled_only=True, student_id=student_id)
        in_progress = [c for c in enrolled if c.get("student_status") != "completed"]
        completed = [c for c in enrolled if c.get("student_status") == "completed"]
        progress_rows = self.supabase.select(
            "lesson_progress", {"student_id": f"eq.{student_id}", "select": "*"}
        )
        study_minutes = round(sum(int(p.get("time_spent_seconds", 0)) for p in progress_rows) / 60.0, 1)
        attempts = self.supabase.select(
            "quiz_attempts", {"student_id": f"eq.{student_id}", "select": "*"}
        )
        avg_quiz = (
            round(sum(float(a.get("percentage", 0.0)) for a in attempts) / len(attempts), 1)
            if attempts
            else 0.0
        )
        certs = self.supabase.select(
            "course_certificates", {"student_id": f"eq.{student_id}", "select": "*"}
        )
        overall_progress = (
            round(sum(c.get("student_progress", 0.0) for c in enrolled) / len(enrolled), 1)
            if enrolled
            else 0.0
        )
        continue_course = in_progress[0] if in_progress else (enrolled[0] if enrolled else None)
        return {
            "enrolled_courses": enrolled,
            "in_progress_count": len(in_progress),
            "completed_count": len(completed),
            "overall_progress": overall_progress,
            "study_minutes": study_minutes,
            "quiz_average": avg_quiz,
            "quiz_attempts_count": len(attempts),
            "certificates": certs,
            "continue_learning": continue_course,
        }

    # ---------------- Interactive Quizzes ----------------
    def get_quiz(self, quiz_id: str, student_id: Optional[str] = None) -> Dict[str, Any]:
        rows = self.supabase.select("quizzes", {"id": f"eq.{quiz_id}", "select": "*"})
        if not rows:
            raise NotFoundError(f"Quiz '{quiz_id}' not found.")
        quiz = rows[0]
        questions = sorted(
            self.supabase.select("quiz_questions", {"quiz_id": f"eq.{quiz_id}", "select": "*"}),
            key=lambda q: q.get("sort_order", 0),
        )
        # Never leak correct_answer before submission
        safe_questions = [
            {
                "id": q["id"],
                "question_type": q["question_type"],
                "prompt": q["prompt"],
                "options": q.get("options", []),
                "points": q.get("points", 1),
            }
            for q in questions
        ]
        attempts = (
            self.supabase.select(
                "quiz_attempts",
                {"quiz_id": f"eq.{quiz_id}", "student_id": f"eq.{student_id}", "select": "*"},
            )
            if student_id
            else []
        )
        return {**quiz, "questions": safe_questions, "attempts": attempts}

    def submit_quiz_attempt(
        self, quiz_id: str, student_id: str, payload: QuizSubmitRequest
    ) -> Dict[str, Any]:
        rows = self.supabase.select("quizzes", {"id": f"eq.{quiz_id}", "select": "*"})
        if not rows:
            raise NotFoundError(f"Quiz '{quiz_id}' not found.")
        quiz = rows[0]
        questions = sorted(
            self.supabase.select("quiz_questions", {"quiz_id": f"eq.{quiz_id}", "select": "*"}),
            key=lambda q: q.get("sort_order", 0),
        )

        max_points = sum(int(q.get("points", 1)) for q in questions)
        score_points = 0.0
        graded_details = []

        for q in questions:
            raw_ans = str(payload.answers.get(q["id"], "")).strip()
            expected = str(q.get("correct_answer", "")).strip()
            qtype = q.get("question_type", "mcq")
            if qtype in {"mcq", "true_false", "fill_blank"}:
                is_correct = raw_ans.lower() == expected.lower()
            else:
                # Short answer / programming: check key concept match
                is_correct = bool(raw_ans) and (
                    expected.lower() in raw_ans.lower() or raw_ans.lower() == expected.lower()
                )
            pts = float(q.get("points", 1)) if is_correct else 0.0
            score_points += pts
            graded_details.append(
                {
                    "question_id": q["id"],
                    "prompt": q["prompt"],
                    "student_answer": raw_ans,
                    "correct_answer": expected,
                    "is_correct": is_correct,
                    "points_awarded": pts,
                    "max_points": q.get("points", 1),
                    "explanation": q.get("explanation", ""),
                }
            )

        pct = round((score_points / max_points) * 100.0, 2) if max_points > 0 else 0.0
        passed = pct >= float(quiz.get("passing_percentage", 70.0))

        attempt = self.supabase.insert(
            "quiz_attempts",
            {
                "quiz_id": quiz_id,
                "course_id": quiz["course_id"],
                "student_id": student_id,
                "score_points": score_points,
                "max_points": max_points,
                "percentage": pct,
                "passed": passed,
            },
        )[0]

        for d in graded_details:
            self.supabase.insert(
                "quiz_answers",
                {
                    "attempt_id": attempt["id"],
                    "question_id": d["question_id"],
                    "student_answer": d["student_answer"],
                    "is_correct": d["is_correct"],
                    "points_awarded": d["points_awarded"],
                },
            )

        return {**attempt, "results": graded_details}

    # ---------------- Verifiable Certificates ----------------
    def issue_certificate(self, course_id: str, user: Dict[str, Any]) -> Dict[str, Any]:
        student_id = user["id"]
        courses = self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "*"})
        if not courses:
            raise NotFoundError(f"Course '{course_id}' not found.")
        course = courses[0]

        enr_rows = self.supabase.select(
            "course_enrollments",
            {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
        )
        if not enr_rows:
            raise EduMindException(
                "You must enroll in and complete this course before claiming a certificate.",
                status_code=400,
                error_code="NOT_ENROLLED",
            )
        if float(enr_rows[0].get("progress_percentage", 0.0)) < 100.0:
            raise EduMindException(
                "Complete 100% of course lessons before generating a completion certificate.",
                status_code=400,
                error_code="COURSE_INCOMPLETE",
            )

        existing = self.supabase.select(
            "course_certificates",
            {"course_id": f"eq.{course_id}", "student_id": f"eq.{student_id}", "select": "*"},
        )
        if existing:
            return existing[0]

        year = datetime.now(timezone.utc).year
        code = f"EDM-{year}-{uuid.uuid4().hex[:8].upper()}"
        return self.supabase.insert(
            "course_certificates",
            {
                "certificate_code": code,
                "course_id": course_id,
                "student_id": student_id,
                "student_name": user.get("full_name") or user.get("email", "Student"),
                "course_title": course["title"],
                "instructor_name": course.get("instructor_name", "EduMind Faculty"),
            },
        )[0]

    def verify_certificate(self, certificate_code: str) -> Dict[str, Any]:
        rows = self.supabase.select(
            "course_certificates", {"certificate_code": f"eq.{certificate_code}", "select": "*"}
        )
        if not rows:
            raise NotFoundError(f"Certificate '{certificate_code}' not found.")
        return {**rows[0], "verified": True}

    # ---------------- Teacher Course Authoring ----------------
    def _assert_course_author(self, course_id: str, user: Dict[str, Any]) -> Dict[str, Any]:
        rows = self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "*"})
        if not rows:
            raise NotFoundError(f"Course '{course_id}' not found.")
        course = rows[0]
        if user["role"] != "admin" and course.get("created_by") != user["id"]:
            raise AuthorizationError("Teachers can only manage courses they created.")
        return course

    def create_course(self, payload: TeacherCourseCreate, user: Dict[str, Any]) -> Dict[str, Any]:
        return self.supabase.insert(
            "courses",
            {
                "slug": _slugify(payload.title),
                "title": payload.title.strip(),
                "description": payload.description.strip(),
                "category_id": payload.category_id,
                "difficulty": payload.difficulty,
                "duration_hours": payload.duration_hours,
                "thumbnail_url": payload.thumbnail_url,
                "learning_objectives": payload.learning_objectives,
                "prerequisites": payload.prerequisites,
                "skills_gained": payload.skills_gained,
                "instructor_name": user.get("full_name") or "EduMind Instructor",
                "created_by": user["id"],
                "is_published": payload.is_published,
                "approval_status": "approved" if user["role"] == "admin" else "pending",
                "total_lessons": 0,
            },
        )[0]

    def update_course(
        self, course_id: str, payload: TeacherCourseUpdate, user: Dict[str, Any]
    ) -> Dict[str, Any]:
        self._assert_course_author(course_id, user)
        updates = {k: v for k, v in payload.model_dump().items() if v is not None}
        if not updates:
            return self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "*"})[0]
        return self.supabase.update("courses", {"id": f"eq.{course_id}"}, updates)[0]

    def delete_course(self, course_id: str, user: Dict[str, Any]) -> Dict[str, Any]:
        self._assert_course_author(course_id, user)
        self.supabase.delete("courses", {"id": f"eq.{course_id}"})
        return {"deleted": course_id}

    def create_module(
        self, course_id: str, payload: TeacherModuleCreate, user: Dict[str, Any]
    ) -> Dict[str, Any]:
        self._assert_course_author(course_id, user)
        return self.supabase.insert(
            "course_modules",
            {
                "course_id": course_id,
                "title": payload.title.strip(),
                "description": payload.description,
                "sort_order": payload.sort_order,
            },
        )[0]

    def create_lesson(
        self, module_id: str, payload: TeacherLessonCreate, user: Dict[str, Any]
    ) -> Dict[str, Any]:
        self._assert_course_author(payload.course_id, user)
        lesson = self.supabase.insert(
            "course_lessons",
            {
                "course_id": payload.course_id,
                "module_id": module_id,
                "title": payload.title.strip(),
                "lesson_type": payload.lesson_type,
                "content_markdown": payload.content_markdown,
                "code_example": payload.code_example,
                "exercise_prompt": payload.exercise_prompt,
                "video_url": payload.video_url,
                "pdf_url": payload.pdf_url,
                "duration_minutes": payload.duration_minutes,
                "sort_order": payload.sort_order,
                "is_preview": payload.is_preview,
            },
        )[0]
        all_lessons = self.supabase.select(
            "course_lessons", {"course_id": f"eq.{payload.course_id}", "select": "id"}
        )
        self.supabase.update(
            "courses", {"id": f"eq.{payload.course_id}"}, {"total_lessons": len(all_lessons)}
        )
        return lesson

    def create_quiz(
        self, course_id: str, payload: TeacherQuizCreate, user: Dict[str, Any]
    ) -> Dict[str, Any]:
        self._assert_course_author(course_id, user)
        quiz = self.supabase.insert(
            "quizzes",
            {
                "course_id": course_id,
                "module_id": payload.module_id,
                "lesson_id": payload.lesson_id,
                "title": payload.title.strip(),
                "difficulty": payload.difficulty,
                "time_limit_minutes": payload.time_limit_minutes,
                "passing_percentage": payload.passing_percentage,
                "is_final_assessment": payload.is_final_assessment,
            },
        )[0]
        created_questions = []
        for idx, q in enumerate(payload.questions, start=1):
            created_questions.append(
                self.supabase.insert(
                    "quiz_questions",
                    {
                        "quiz_id": quiz["id"],
                        "question_type": q.question_type,
                        "prompt": q.prompt,
                        "options": q.options,
                        "correct_answer": q.correct_answer,
                        "explanation": q.explanation,
                        "points": q.points,
                        "sort_order": idx,
                    },
                )[0]
            )
        return {**quiz, "questions": created_questions}

    # ---------------- Admin Moderation ----------------
    def moderate_course(
        self, course_id: str, payload: AdminCourseModeration
    ) -> Dict[str, Any]:
        rows = self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "id"})
        if not rows:
            raise NotFoundError(f"Course '{course_id}' not found.")
        updates = {k: v for k, v in payload.model_dump().items() if v is not None}
        if not updates:
            return self.supabase.select("courses", {"id": f"eq.{course_id}", "select": "*"})[0]
        return self.supabase.update("courses", {"id": f"eq.{course_id}"}, updates)[0]


def Boolean(val: Any) -> bool:
    return bool(val)


def get_lms_service(
    supabase: SupabaseService = Depends(get_supabase_service),
) -> LMSService:
    return LMSService(supabase)
