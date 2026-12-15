"""AI Personal Tutor API endpoints backed by NVIDIA NIM (Primary) -> Google Gemini (Backup)."""

from typing import Any, Dict

from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user, rate_limiter
from app.core.exceptions import AuthorizationError, NotFoundError
from app.schemas.tutor import TutorChatRequest
from app.services.ai.ai_router import AIRouter, get_ai_router
from app.services.ai.conversation_manager import ConversationManager
from app.services.supabase_service import SupabaseService, get_supabase_service
from app.utils.response_formatter import success_response

router = APIRouter(
    prefix="/tutor",
    tags=["AI Personal Tutor"],
    dependencies=[Depends(rate_limiter)],
)

FALLBACK_NOTICE = (
    "Your primary AI service is temporarily unavailable. "
    "EduMind AI has switched to Gemini to continue your session."
)


@router.get("/status")
def get_tutor_ai_status(
    _current_user: Dict[str, Any] = Depends(get_current_user),
    ai_router: AIRouter = Depends(get_ai_router),
) -> Dict[str, Any]:
    """Return safe, non-sensitive active AI provider status for the chatbot indicator."""
    snap = ai_router.get_monitoring_snapshot()
    active = snap["active_provider"]
    if active == "nvidia":
        label = "NVIDIA AI — Active"
    elif active == "gemini":
        label = "Gemini Backup — Active"
    else:
        label = "AI Temporarily Unavailable"
    return success_response(
        {
            "active_provider": active,
            "status_label": label,
            "nvidia_status": snap["nvidia"]["status"],
            "gemini_status": snap["gemini"]["status"],
        }
    )


@router.post("/chat")
def tutor_chat(
    payload: TutorChatRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    ai_router: AIRouter = Depends(get_ai_router),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Send a student message through NVIDIA NIM (primary) with automatic failover to Gemini."""
    user_id = current_user["id"]
    conv = ConversationManager(supabase)

    session_id, history_messages = conv.load_or_create_session(
        user_id=user_id,
        session_id=payload.session_id,
        message=payload.message,
        subject=payload.subject,
        mode=payload.mode,
    )

    system_prompt = conv.build_system_prompt(
        subject=payload.subject,
        academic_level=payload.academic_level,
        mode=payload.mode,
    )
    user_prompt = conv.build_user_prompt(
        message=payload.message,
        study_material_context=payload.study_material_context,
    )

    dedupe_key = f"{user_id}:{session_id}:{payload.mode}:{payload.message.strip()}"
    ai_resp = ai_router.chat(
        prompt=user_prompt,
        system_instruction=system_prompt,
        history=history_messages,
        temperature=0.5,
        dedupe_key=dedupe_key,
    )

    conv.save_turn(
        session_id=session_id,
        user_id=user_id,
        user_message=payload.message,
        assistant_reply=ai_resp.text,
        mode=payload.mode,
    )

    return success_response(
        {
            "session_id": session_id,
            "mode": payload.mode,
            "subject": payload.subject,
            "reply": ai_resp.text,
            "provider": ai_resp.provider,
            "model": ai_resp.model,
            "latency_ms": ai_resp.latency_ms,
            "fallback_used": ai_resp.fallback_used,
            "fallback_notice": FALLBACK_NOTICE if ai_resp.fallback_used else None,
        }
    )


@router.get("/history")
def list_chat_history(
    current_user: Dict[str, Any] = Depends(get_current_user),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    sessions = supabase.select(
        "chat_sessions",
        {
            "user_id": f"eq.{current_user['id']}",
            "order": "updated_at.desc",
            "select": "*",
        },
    )
    return success_response(sessions)


@router.get("/history/{session_id}")
def get_chat_session(
    session_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    sessions = supabase.select(
        "chat_sessions", {"id": f"eq.{session_id}", "select": "*"}
    )
    if not sessions:
        raise NotFoundError(f"Chat session '{session_id}' not found.")
    session = sessions[0]
    if session["user_id"] != current_user["id"]:
        raise AuthorizationError("You can only view your own chat history.")

    messages = supabase.select(
        "chat_messages",
        {
            "session_id": f"eq.{session_id}",
            "order": "created_at.asc",
            "select": "*",
        },
    )
    return success_response({**session, "messages": messages})


@router.delete("/history/{session_id}", status_code=status.HTTP_200_OK)
def delete_chat_session(
    session_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    sessions = supabase.select(
        "chat_sessions", {"id": f"eq.{session_id}", "select": "id,user_id"}
    )
    if not sessions:
        raise NotFoundError(f"Chat session '{session_id}' not found.")
    if sessions[0]["user_id"] != current_user["id"]:
        raise AuthorizationError("You can only delete your own chat sessions.")

    supabase.delete("chat_sessions", {"id": f"eq.{session_id}"})
    return success_response({"deleted": session_id}, message="Conversation deleted.")
