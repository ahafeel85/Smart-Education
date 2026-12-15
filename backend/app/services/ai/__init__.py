"""Dual-provider AI routing package (Primary: NVIDIA NIM, Backup: Google Gemini)."""

from app.services.ai.ai_router import AIRouter, get_ai_router
from app.services.ai.base_provider import AIRequest, AIResponse, BaseAIProvider, ProviderError
from app.services.ai.circuit_breaker import CircuitBreaker
from app.services.ai.conversation_manager import ConversationManager
from app.services.ai.fallback_manager import FallbackManager
from app.services.ai.gemini_provider import GeminiBackupProvider
from app.services.ai.nvidia_provider import NvidiaNIMProvider

__all__ = [
    "AIRequest",
    "AIResponse",
    "AIRouter",
    "BaseAIProvider",
    "CircuitBreaker",
    "ConversationManager",
    "FallbackManager",
    "GeminiBackupProvider",
    "NvidiaNIMProvider",
    "ProviderError",
    "get_ai_router",
]
