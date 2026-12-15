"""Personalized AI Learning Roadmap & Task Management Service."""

from typing import Any, Dict, List

from fastapi import Depends

from app.core.exceptions import AuthorizationError, NotFoundError
from app.schemas.roadmap import RoadmapGenerateRequest, RoadmapTaskUpdateRequest
from app.services.analytics_service import AnalyticsService, get_analytics_service
from app.services.gemini_service import GeminiService, get_gemini_service
from app.services.supabase_service import SupabaseService, get_supabase_service

ROADMAP_SYSTEM_PROMPT = """You are an educational planner for EduMind AI+.
Create realistic, well-paced 4-week study roadmaps that fit within the student's available weekly hours.
Never assign impossible daily workloads. Return ONLY valid JSON.
"""


class RoadmapService:
    def __init__(
        self,
        gemini: GeminiService,
        supabase: SupabaseService,
        analytics: AnalyticsService,
    ) -> None:
        self.gemini = gemini
        self.supabase = supabase
        self.analytics = analytics

    def generate_roadmap(
        self,
        req: RoadmapGenerateRequest,
        current_user: Dict[str, Any],
    ) -> Dict[str, Any]:
        student_id = current_user["id"]
        perf = self.analytics.get_student_analytics(student_id, current_user)
        weak_topics = req.focus_topics or perf.weak_topics or [req.goal]
        max_weekly_minutes = int(req.weekly_hours * 60)

        prompt = f"""Build a realistic 4-week learning roadmap as JSON.

Goal: {req.goal}
Academic Level: {req.academic_level}
Available Study Time: {req.weekly_hours} hours/week ({max_weekly_minutes} minutes/week max)
Priority / Weak Topics: {', '.join(weak_topics)}
Strong Topics: {', '.join(perf.strong_topics) or 'None recorded yet'}

Return ONLY valid JSON:
{{
  "title": "<concise roadmap title>",
  "weekly_schedule": [
    {{"day": "MON", "focus": "..."}},
    {{"day": "WED", "focus": "..."}},
    {{"day": "FRI", "focus": "..."}}
  ],
  "tasks": [
    {{
      "week_number": 1,
      "title": "<task title>",
      "topic": "<topic>",
      "description": "<clear study activity>",
      "estimated_minutes": <15-90>,
      "priority": "<high|medium|low>"
    }}
  ]
}}"""

        raw = self.gemini.generate_json(
            prompt=prompt,
            system_instruction=ROADMAP_SYSTEM_PROMPT,
            max_retries=2,
            temperature=0.3,
        )

        roadmap_rows = self.supabase.insert(
            "learning_roadmaps",
            {
                "student_id": student_id,
                "title": raw.get("title") or f"Roadmap: {req.goal}",
                "goal": req.goal,
                "academic_level": req.academic_level,
                "weekly_hours": req.weekly_hours,
                "overall_progress": 0.0,
                "weekly_schedule": raw.get("weekly_schedule") or [],
            },
        )
        roadmap = roadmap_rows[0]
        roadmap_id = roadmap["id"]

        tasks_input = raw.get("tasks") or []
        task_payloads = [
            {
                "roadmap_id": roadmap_id,
                "student_id": student_id,
                "week_number": max(1, int(t.get("week_number", 1))),
                "title": t.get("title", "Study Session"),
                "topic": t.get("topic"),
                "description": t.get("description", ""),
                "estimated_minutes": max(10, min(120, int(t.get("estimated_minutes", 30)))),
                "priority": t.get("priority")
                if t.get("priority") in {"low", "medium", "high"}
                else "medium",
                "status": "pending",
            }
            for t in tasks_input[:16]
        ]

        saved_tasks = (
            self.supabase.insert("roadmap_tasks", task_payloads)
            if task_payloads
            else []
        )
        return {**roadmap, "tasks": saved_tasks}

    def list_roadmaps(self, current_user: Dict[str, Any]) -> List[Dict[str, Any]]:
        roadmaps = self.supabase.select(
            "learning_roadmaps",
            {
                "student_id": f"eq.{current_user['id']}",
                "order": "created_at.desc",
                "select": "*",
            },
        )
        for rm in roadmaps:
            rm["tasks"] = self.supabase.select(
                "roadmap_tasks",
                {
                    "roadmap_id": f"eq.{rm['id']}",
                    "order": "week_number.asc,created_at.asc",
                    "select": "*",
                },
            )
        return roadmaps

    def get_roadmap(self, roadmap_id: str, current_user: Dict[str, Any]) -> Dict[str, Any]:
        rows = self.supabase.select(
            "learning_roadmaps", {"id": f"eq.{roadmap_id}", "select": "*"}
        )
        if not rows:
            raise NotFoundError(f"Roadmap '{roadmap_id}' not found.")
        rm = rows[0]
        if current_user["role"] != "admin" and rm["student_id"] != current_user["id"]:
            raise AuthorizationError("You can only view your own learning roadmap.")
        rm["tasks"] = self.supabase.select(
            "roadmap_tasks",
            {
                "roadmap_id": f"eq.{roadmap_id}",
                "order": "week_number.asc,created_at.asc",
                "select": "*",
            },
        )
        return rm

    def update_task_status(
        self,
        task_id: str,
        req: RoadmapTaskUpdateRequest,
        current_user: Dict[str, Any],
    ) -> Dict[str, Any]:
        rows = self.supabase.select(
            "roadmap_tasks", {"id": f"eq.{task_id}", "select": "*"}
        )
        if not rows:
            raise NotFoundError(f"Task '{task_id}' not found.")
        task = rows[0]
        if current_user["role"] != "admin" and task["student_id"] != current_user["id"]:
            raise AuthorizationError("You can only update your own roadmap tasks.")

        updated = self.supabase.update(
            "roadmap_tasks", {"id": f"eq.{task_id}"}, {"status": req.status}
        )[0]

        # Recompute overall roadmap progress from actual task records
        all_tasks = self.supabase.select(
            "roadmap_tasks",
            {"roadmap_id": f"eq.{task['roadmap_id']}", "select": "status"},
        )
        if all_tasks:
            done = sum(1 for t in all_tasks if t.get("status") == "completed")
            pct = round((done / len(all_tasks)) * 100.0, 2)
            self.supabase.update(
                "learning_roadmaps",
                {"id": f"eq.{task['roadmap_id']}"},
                {"overall_progress": pct},
            )

        return updated


def get_roadmap_service(
    gemini: GeminiService = Depends(get_gemini_service),
    supabase: SupabaseService = Depends(get_supabase_service),
    analytics: AnalyticsService = Depends(get_analytics_service),
) -> RoadmapService:
    return RoadmapService(gemini=gemini, supabase=supabase, analytics=analytics)
