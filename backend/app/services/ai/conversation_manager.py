"""Conversation continuity & Supabase chat persistence manager."""

from typing import Any, Dict, List, Optional, Tuple

from app.core.exceptions import AuthorizationError, NotFoundError
from app.services.supabase_service import SupabaseService

MODE_INSTRUCTIONS = {
    "explain_like_10": "Explain simply using everyday analogies suitable for a 10-year-old.",
    "detailed_explanation": "Provide a clear, structured, step-by-step academic explanation with worked examples.",
    "generate_notes": "Produce concise, bulleted study notes with key formulas, definitions, and edge cases.",
    "generate_quiz": "Create a 5-question multiple-choice quiz with an answer key at the bottom.",
    "summarize_chapter": "Summarize the key takeaways, concepts, and relationships cleanly.",
    "generate_flashcards": "Generate 6 Q&A flashcards formatted clearly as Front / Back pairs.",
    "practice_questions": "Provide 4 progressive practice questions (Easy to Challenging) with hints.",
}


class ConversationManager:
    """Preserves student conversation history across provider switches with strict ownership checks."""

    def __init__(self, supabase: SupabaseService) -> None:
        self.supabase = supabase

    def load_or_create_session(
        self,
        user_id: str,
        session_id: Optional[str],
        message: str,
        subject: Optional[str],
        mode: str,
        max_history: int = 12,
    ) -> Tuple[str, List[Dict[str, str]]]:
        if session_id:
            sessions = self.supabase.select(
                "chat_sessions", {"id": f"eq.{session_id}", "select": "*"}
            )
            if not sessions:
                raise NotFoundError(f"Chat session '{session_id}' not found.")
            if sessions[0]["user_id"] != user_id:
                raise AuthorizationError("You do not own this chat session.")
            history = self.supabase.select(
                "chat_messages",
                {
                    "session_id": f"eq.{session_id}",
                    "order": "created_at.asc",
                    "select": "role,content",
                },
            )
            return session_id, history[-max_history:]

        title = message.strip()[:72]
        created = self.supabase.insert(
            "chat_sessions",
            {
                "user_id": user_id,
                "title": title,
                "subject": subject or "General",
                "mode": mode,
            },
        )
        return created[0]["id"], []

    @staticmethod
    def build_system_prompt(subject: Optional[str], academic_level: Optional[str], mode: str) -> str:
        mode_rule = MODE_INSTRUCTIONS.get(mode, MODE_INSTRUCTIONS["detailed_explanation"])
        return (
            "You are EduMind AI+ Personal Tutor — a patient, knowledgeable teacher. "
            f"Subject: {subject or 'General'}. Student level: {academic_level or 'Secondary'}. "
            f"Mode instructions: {mode_rule}"
        )

    @staticmethod
    def build_user_prompt(message: str, study_material_context: Optional[str]) -> str:
        if study_material_context:
            return (
                f"Study Material Context:\n{study_material_context}\n\n"
                f"Student Question:\n{message}"
            )
        return message

    def save_turn(
        self,
        session_id: str,
        user_id: str,
        user_message: str,
        assistant_reply: str,
        mode: str,
    ) -> None:
        self.supabase.insert(
            "chat_messages",
            [
                {
                    "session_id": session_id,
                    "user_id": user_id,
                    "role": "user",
                    "content": user_message,
                    "mode": mode,
                },
                {
                    "session_id": session_id,
                    "user_id": user_id,
                    "role": "assistant",
                    "content": assistant_reply,
                    "mode": mode,
                },
            ],
        )
