"""EduMind AI+ FastAPI Application Entrypoint."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import (
    analytics,
    auth,
    dashboard,
    exams,
    lms,
    questions,
    roadmap,
    tutor,
)
from app.core.config import get_settings
from app.core.exceptions import EduMindException, edumind_exception_handler
from app.core.logging import setup_logging


def create_app() -> FastAPI:
    settings = get_settings()
    setup_logging(debug=settings.app_debug)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="EduMind AI+ — Intelligent Education, AI Examination Evaluator, Tutor & Analytics API",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    app.add_exception_handler(EduMindException, edumind_exception_handler)

    prefix = settings.api_v1_prefix
    app.include_router(auth.router, prefix=prefix)
    app.include_router(tutor.router, prefix=prefix)
    app.include_router(exams.router, prefix=prefix)
    app.include_router(analytics.router, prefix=prefix)
    app.include_router(questions.router, prefix=prefix)
    app.include_router(roadmap.router, prefix=prefix)
    app.include_router(dashboard.router, prefix=prefix)
    app.include_router(lms.router, prefix=prefix)

    @app.get("/health", tags=["Health"])
    def health_check() -> dict:
        return {
            "status": "ok",
            "service": settings.app_name,
            "version": settings.app_version,
            "supabase_configured": settings.is_supabase_configured,
            "gemini_configured": settings.is_gemini_configured,
        }

    return app


app = create_app()
