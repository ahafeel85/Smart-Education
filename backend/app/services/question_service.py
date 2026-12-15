"""Teacher-only AI Question Paper Generator service with strict mark validation."""

from typing import Any, Dict, List

from fastapi import Depends
from pydantic import ValidationError

from app.core.exceptions import AuthorizationError, ExternalServiceError, NotFoundError
from app.schemas.examination import GeneratedPaperOutput, QuestionPaperRequest
from app.services.gemini_service import GeminiService, get_gemini_service
from app.services.supabase_service import SupabaseService, get_supabase_service

QUESTION_GEN_SYSTEM_PROMPT = """You are a senior curriculum designer for EduMind AI+.
Generate balanced, original examination papers with an accurate answer key and marking scheme.
Critical constraints:
1. The sum of marks across ALL questions MUST exactly equal total_marks.
2. The total number of questions MUST exactly equal num_questions.
3. Every question must be unique (no duplicates) and belong to the requested topics and question_types.
4. Return ONLY valid JSON matching the requested schema.
"""


class QuestionService:
    def __init__(self, gemini: GeminiService, supabase: SupabaseService) -> None:
        self.gemini = gemini
        self.supabase = supabase

    def generate_paper(
        self,
        req: QuestionPaperRequest,
        teacher_id: str,
    ) -> Dict[str, Any]:
        prompt = f"""Generate a structured examination paper as JSON.

Subject: {req.subject}
Grade: {req.grade}
Academic Level: {req.academic_level}
Topics: {', '.join(req.topics)}
Difficulty: {req.difficulty}
Number of Questions: {req.num_questions}
Allowed Question Types: {', '.join(req.question_types)}
Total Marks (MUST sum to exact value): {req.total_marks}
Duration (minutes): {req.duration_minutes}

Return ONLY valid JSON:
{{
  "title": "{req.subject} · Unit Assessment",
  "subject": "{req.subject}",
  "grade": "{req.grade}",
  "duration_minutes": {req.duration_minutes},
  "total_marks": {req.total_marks},
  "sections": [
    {{
      "section_code": "A",
      "title": "Section Title",
      "section_marks": <sum of marks in section>,
      "questions": [
        {{
          "number": 1,
          "question_text": "...",
          "question_type": "<one of allowed types>",
          "topic": "<one of requested topics>",
          "difficulty": "<Easy|Medium|Hard>",
          "marks": <number>,
          "options": ["A) ...", "B) ..."] or null,
          "answer": "<model answer>",
          "marking_scheme": "<rubric notes>"
        }}
      ]
    }}
  ]
}}"""

        raw = self.gemini.generate_json(
            prompt=prompt,
            system_instruction=QUESTION_GEN_SYSTEM_PROMPT,
            max_retries=2,
            temperature=0.3,
        )

        try:
            validated = GeneratedPaperOutput.model_validate(raw)
        except ValidationError as exc:
            raise ExternalServiceError(
                f"Generated question paper failed validation: {exc.errors()[0]['msg']}",
                status_code=502,
            ) from exc

        all_questions = [q for sec in validated.sections for q in sec.questions]
        if len(all_questions) != req.num_questions:
            raise ExternalServiceError(
                f"Generated {len(all_questions)} questions instead of requested {req.num_questions}.",
                status_code=502,
            )

        normalized_texts = [q.question_text.strip().lower() for q in all_questions]
        if len(set(normalized_texts)) != len(normalized_texts):
            raise ExternalServiceError(
                "Generated paper contained duplicate questions. Please retry.",
                status_code=502,
            )

        answer_key = [
            {"number": q.number, "answer": q.answer, "marks": q.marks}
            for q in all_questions
        ]
        marking_scheme = [
            {"number": q.number, "marking_scheme": q.marking_scheme, "marks": q.marks}
            for q in all_questions
        ]

        saved_rows = self.supabase.insert(
            "generated_question_papers",
            {
                "teacher_id": teacher_id,
                "title": validated.title,
                "subject": validated.subject,
                "grade": validated.grade,
                "academic_level": req.academic_level,
                "topics": req.topics,
                "difficulty": req.difficulty,
                "total_marks": validated.total_marks,
                "duration_minutes": validated.duration_minutes,
                "sections": [s.model_dump() for s in validated.sections],
                "answer_key": answer_key,
                "marking_scheme": marking_scheme,
            },
        )
        return saved_rows[0] if saved_rows else validated.model_dump()

    def list_papers(self, current_user: Dict[str, Any]) -> List[Dict[str, Any]]:
        if current_user["role"] == "admin":
            return self.supabase.select(
                "generated_question_papers", {"order": "created_at.desc", "select": "*"}
            )
        return self.supabase.select(
            "generated_question_papers",
            {
                "teacher_id": f"eq.{current_user['id']}",
                "order": "created_at.desc",
                "select": "*",
            },
        )

    def get_paper(self, paper_id: str, current_user: Dict[str, Any]) -> Dict[str, Any]:
        rows = self.supabase.select(
            "generated_question_papers", {"id": f"eq.{paper_id}", "select": "*"}
        )
        if not rows:
            raise NotFoundError(f"Question paper '{paper_id}' not found.")
        paper = rows[0]
        if (
            current_user["role"] != "admin"
            and paper["teacher_id"] != current_user["id"]
        ):
            raise AuthorizationError("You can only access your own generated papers.")
        return paper

    def delete_paper(self, paper_id: str, current_user: Dict[str, Any]) -> None:
        self.get_paper(paper_id, current_user)
        self.supabase.delete("generated_question_papers", {"id": f"eq.{paper_id}"})


def get_question_service(
    gemini: GeminiService = Depends(get_gemini_service),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> QuestionService:
    return QuestionService(gemini=gemini, supabase=supabase)
