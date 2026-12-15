"""Shared Pytest fixtures, in-memory fake Supabase/Gemini doubles, and JWT helpers."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import jwt
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.services.ai.ai_router import AIRouter, get_ai_router
from app.services.ai.base_provider import AIRequest, AIResponse, BaseAIProvider, ProviderError
from app.services.gemini_service import get_gemini_service
from app.services.ocr_service import DocumentExtractionResult, get_ocr_service
from app.services.supabase_service import get_supabase_service

TEST_JWT_SECRET = "test-super-secret-jwt-key-for-pytest-only-32bytes"


def make_token(user_id: str, email: str, role: str) -> str:
    return jwt.encode(
        {
            "sub": user_id,
            "email": email,
            "app_metadata": {"role": role},
        },
        TEST_JWT_SECRET,
        algorithm="HS256",
    )


class InMemorySupabase:
    """Deterministic in-memory Supabase double for fast, isolated API tests."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.rate_buckets: Dict[str, List[float]] = {}
        self.tables: Dict[str, List[Dict[str, Any]]] = {
            "profiles": [
                {
                    "id": "student-1",
                    "email": "alex@example.edu",
                    "full_name": "Alex Morgan",
                    "role": "student",
                    "learning_streak": 12,
                },
                {
                    "id": "student-2",
                    "email": "noah@example.edu",
                    "full_name": "Noah Brooks",
                    "role": "student",
                    "learning_streak": 4,
                },
                {
                    "id": "teacher-1",
                    "email": "maya@example.edu",
                    "full_name": "Maya Patel",
                    "role": "teacher",
                    "learning_streak": 0,
                },
                {
                    "id": "admin-1",
                    "email": "admin@example.edu",
                    "full_name": "Platform Admin",
                    "role": "admin",
                    "learning_streak": 0,
                },
            ],
            "classes": [{"id": "class-10a", "name": "CS 10A", "grade": "Grade 10"}],
            "class_memberships": [{"id": "cm-1", "class_id": "class-10a", "student_id": "student-1"}],
            "teacher_assignments": [{"id": "ta-1", "teacher_id": "teacher-1", "class_id": "class-10a"}],
            "courses": [{"id": "course-1", "title": "Python"}],
            "enrollments": [
                {
                    "id": "enr-1",
                    "student_id": "student-1",
                    "course_id": "course-1",
                    "completed_lessons": 13,
                    "progress_percentage": 62.0,
                }
            ],
            "examinations": [
                {
                    "id": "exam-1",
                    "title": "Algorithms — Unit 2",
                    "subject": "Computer Science",
                    "class_id": "class-10a",
                    "maximum_marks": 10,
                }
            ],
            "chat_sessions": [],
            "chat_messages": [],
            "student_answers": [],
            "evaluation_results": [],
            "learning_roadmaps": [],
            "roadmap_tasks": [],
            "generated_question_papers": [],
        }
        self.uploaded_files: Dict[str, bytes] = {}

    def consume_rate_limit(self, bucket_key: str, limit: int, window_seconds: int = 60) -> bool:
        bucket = self.rate_buckets.setdefault(bucket_key, [])
        bucket.append(0.0)
        return len(bucket) <= limit

    def _matches(self, row: Dict[str, Any], params: Dict[str, str]) -> bool:
        for k, v in params.items():
            if k in {"select", "order"}:
                continue
            if v.startswith("eq."):
                if str(row.get(k)) != v[3:]:
                    return False
            elif v.startswith("in.(") and v.endswith(")"):
                allowed = set(v[4:-1].split(","))
                if str(row.get(k)) not in allowed:
                    return False
        return True

    def select(self, table: str, params: Optional[Dict[str, str]] = None, **_kwargs: Any) -> List[Dict[str, Any]]:
        rows = [dict(r) for r in self.tables.get(table, []) if self._matches(r, params or {})]
        return rows

    def insert(self, table: str, payload: Dict[str, Any] | List[Dict[str, Any]], **_kwargs: Any) -> List[Dict[str, Any]]:
        items = payload if isinstance(payload, list) else [payload]
        inserted = []
        now = datetime.now(timezone.utc).isoformat()
        for item in items:
            row = dict(item)
            row.setdefault("id", str(uuid.uuid4()))
            row.setdefault("created_at", now)
            row.setdefault("updated_at", now)
            self.tables.setdefault(table, []).append(row)
            inserted.append(dict(row))
        return inserted

    def update(self, table: str, filters: Dict[str, str], payload: Dict[str, Any], **_kwargs: Any) -> List[Dict[str, Any]]:
        updated = []
        for row in self.tables.get(table, []):
            if self._matches(row, filters):
                row.update(payload)
                row["updated_at"] = datetime.now(timezone.utc).isoformat()
                updated.append(dict(row))
        return updated

    def delete(self, table: str, filters: Dict[str, str], **_kwargs: Any) -> List[Dict[str, Any]]:
        kept = []
        deleted = []
        for row in self.tables.get(table, []):
            if self._matches(row, filters):
                deleted.append(dict(row))
            else:
                kept.append(row)
        self.tables[table] = kept
        return deleted

    def get_profile(self, user_id: str) -> Optional[Dict[str, Any]]:
        rows = self.select("profiles", {"id": f"eq.{user_id}"})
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
        return self.insert(
            "profiles",
            {
                "email": email,
                "full_name": full_name,
                "role": role,
                "grade": grade,
                "academic_level": academic_level,
            },
        )[0]

    def upload_file(self, object_path: str, raw_bytes: bytes, content_type: str) -> str:
        self.uploaded_files[object_path] = raw_bytes
        return f"exam-submissions/{object_path}"

    def create_signed_download_url(self, storage_path: str, expires_in: int = 300) -> str:
        return f"https://demo.supabase.co/storage/v1/object/sign/{storage_path}?token=signed&expiresIn={expires_in}"

    def is_teacher_authorized_for_student(self, teacher_id: str, student_id: str) -> bool:
        assignments = self.select("teacher_assignments", {"teacher_id": f"eq.{teacher_id}"})
        class_ids = [a["class_id"] for a in assignments]
        if not class_ids:
            return False
        memberships = self.select(
            "class_memberships",
            {"class_id": f"in.({','.join(class_ids)})", "student_id": f"eq.{student_id}"},
        )
        return len(memberships) > 0


class StubGemini:
    def __init__(self) -> None:
        self.next_json: Optional[Dict[str, Any]] = None

    def generate_text(self, prompt: str, **_kwargs: Any) -> str:
        return f"Step-by-step explanation for: {prompt[:60]}"

    def generate_json(self, prompt: str, **_kwargs: Any) -> Dict[str, Any]:
        if self.next_json is not None:
            return dict(self.next_json)

        if "Generate a structured examination paper" in prompt:
            return {
                "title": "Computer Science · Unit Assessment",
                "subject": "Computer Science",
                "grade": "Grade 10",
                "duration_minutes": 60,
                "total_marks": 10,
                "sections": [
                    {
                        "section_code": "A",
                        "title": "Short Answer",
                        "section_marks": 10,
                        "questions": [
                            {
                                "number": 1,
                                "question_text": "Explain why binary search runs in O(log n) time.",
                                "question_type": "Short Answer",
                                "topic": "Algorithms",
                                "difficulty": "Medium",
                                "marks": 5,
                                "options": None,
                                "answer": "Each comparison halves the remaining sorted search space.",
                                "marking_scheme": "Sorted input (2), halving recurrence (3).",
                            },
                            {
                                "number": 2,
                                "question_text": "Write a Python function to sum a list of integers.",
                                "question_type": "Short Answer",
                                "topic": "Loops",
                                "difficulty": "Easy",
                                "marks": 5,
                                "options": None,
                                "answer": "def total(nums): return sum(nums)",
                                "marking_scheme": "Valid def syntax (2), correct loop/return (3).",
                            },
                        ],
                    }
                ],
            }

        if "Build a realistic 4-week learning roadmap" in prompt:
            return {
                "title": "Python Mastery Plan",
                "weekly_schedule": [{"day": "MON", "focus": "Loops"}],
                "tasks": [
                    {
                        "week_number": 1,
                        "title": "Practice for-loops",
                        "topic": "Loops",
                        "description": "Solve 5 loop exercises",
                        "estimated_minutes": 30,
                        "priority": "high",
                    }
                ],
            }

        # Default exam evaluation response
        return {
            "total_marks": 8.5,
            "maximum_marks": 10,
            "percentage": 85.0,
            "grade": "Excellent",
            "correct_points": ["Sorted array precondition", "Halving gives O(log n)"],
            "missing_points": ["Not-found base case when low > high"],
            "incorrect_points": [],
            "feedback": "Strong conceptual answer; include termination condition for full marks.",
            "improvement_suggestions": ["Trace an absent target example."],
            "recommended_topics": ["Binary Search Edge Cases"],
            "topic_performance": [
                {"topic": "Algorithms", "score_percentage": 85.0, "status": "strong"}
            ],
            "marking_breakdown": [
                {
                    "criterion": "Concept accuracy",
                    "awarded_marks": 3.5,
                    "max_marks": 4.0,
                    "justification": "Correct midpoint and sorted input.",
                },
                {
                    "criterion": "Method and reasoning",
                    "awarded_marks": 3.0,
                    "max_marks": 3.0,
                    "justification": "Clear halving explanation.",
                },
                {
                    "criterion": "Completeness",
                    "awarded_marks": 2.0,
                    "max_marks": 3.0,
                    "justification": "Missing absent-target termination.",
                },
            ],
            "evaluation_confidence": "high",
            "requires_teacher_review": True,
        }


class StubOCR:
    def process_document(self, raw_bytes: bytes, detected_kind: str) -> DocumentExtractionResult:
        if detected_kind == "pdf":
            from app.utils.pdf_extractor import extract_pdf_text

            res = extract_pdf_text(raw_bytes)
            return DocumentExtractionResult(
                extracted_text=res.text,
                source_kind="pdf",
                page_count=res.page_count,
                ocr_used=False,
                ocr_confidence=100.0,
                warning=None,
            )
        return DocumentExtractionResult(
            extracted_text="Binary search halves the sorted array every step.",
            source_kind=detected_kind,
            page_count=1,
            ocr_used=True,
            ocr_confidence=88.5,
            warning=None,
        )


class ControllableProvider(BaseAIProvider):
    """Deterministic controllable AI provider for testing failover, retries, and continuity."""

    def __init__(self, name: str, model: str) -> None:
        self.provider_name = name
        self._model = model
        self.configured = True
        self.next_error: Optional[ProviderError] = None
        self.calls: List[AIRequest] = []

    @property
    def is_configured(self) -> bool:
        return self.configured

    @property
    def model_name(self) -> str:
        return self._model

    def set_model(self, model: str) -> None:
        self._model = model.strip()

    def generate(self, request: AIRequest, timeout: float = 25.0) -> AIResponse:
        self.calls.append(request)
        if self.next_error is not None:
            raise self.next_error
        return AIResponse(
            text=f"[{self.provider_name}] Step-by-step answer for: {request.prompt[:60]}",
            provider=self.provider_name,
            model=self._model,
            latency_ms=42.5,
        )


@pytest.fixture
def test_env():
    settings = Settings(
        _env_file=None,
        SUPABASE_URL="https://demo.supabase.co",
        SUPABASE_ANON_KEY="demo-anon",
        SUPABASE_SERVICE_ROLE_KEY="demo-service",
        SUPABASE_JWT_SECRET=TEST_JWT_SECRET,
        NVIDIA_API_KEY="demo-nvidia",
        NVIDIA_BASE_URL="https://integrate.api.nvidia.com/v1",
        NVIDIA_MODEL="meta/llama-3.3-70b-instruct",
        GEMINI_API_KEY="demo-gemini",
        GEMINI_MODEL="gemini-3.5-flash-lite",
        TURNSTILE_SECRET_KEY="",
    )
    fake_db = InMemorySupabase(settings)
    fake_gemini = StubGemini()
    fake_ocr = StubOCR()
    fake_nvidia_provider = ControllableProvider("nvidia", "meta/llama-3.3-70b-instruct")
    fake_gemini_provider = ControllableProvider("gemini", "gemini-3.5-flash-lite")
    fake_ai_router = AIRouter(
        primary=fake_nvidia_provider,
        backup=fake_gemini_provider,
        timeout_seconds=10.0,
        max_retries=1,
        retry_backoff_seconds=0.0,
        breaker_threshold=3,
        breaker_cooldown_seconds=60.0,
    )

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_supabase_service] = lambda: fake_db
    app.dependency_overrides[get_gemini_service] = lambda: fake_gemini
    app.dependency_overrides[get_ocr_service] = lambda: fake_ocr
    app.dependency_overrides[get_ai_router] = lambda: fake_ai_router

    client = TestClient(app)
    return {
        "client": client,
        "db": fake_db,
        "gemini": fake_gemini,
        "nvidia_provider": fake_nvidia_provider,
        "gemini_provider": fake_gemini_provider,
        "ai_router": fake_ai_router,
        "student_headers": {"Authorization": f"Bearer {make_token('student-1', 'alex@example.edu', 'student')}"},
        "student2_headers": {"Authorization": f"Bearer {make_token('student-2', 'noah@example.edu', 'student')}"},
        "teacher_headers": {"Authorization": f"Bearer {make_token('teacher-1', 'maya@example.edu', 'teacher')}"},
        "admin_headers": {"Authorization": f"Bearer {make_token('admin-1', 'admin@example.edu', 'admin')}"},
    }
