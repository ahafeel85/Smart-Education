"""AI Weakness Detector & Real-Data Student Performance Analytics Service."""

from collections import Counter, defaultdict
from typing import Any, Dict, List

from fastapi import Depends

from app.core.exceptions import AuthorizationError
from app.schemas.analytics import (
    RecommendationItem,
    StudentAnalyticsResponse,
    SubjectAnalyticsItem,
    TopicAnalyticsItem,
)
from app.services.supabase_service import SupabaseService, get_supabase_service

MIN_EVALUATIONS_THRESHOLD = 3


def _classify_mastery(avg: float) -> str:
    if avg >= 80.0:
        return "strong"
    if avg >= 65.0:
        return "developing"
    return "weak"


class AnalyticsService:
    def __init__(self, supabase: SupabaseService) -> None:
        self.supabase = supabase

    def _authorize_target_student(
        self, target_student_id: str, current_user: Dict[str, Any]
    ) -> None:
        role = current_user["role"]
        if role == "admin":
            return
        if role == "student":
            if target_student_id != current_user["id"]:
                raise AuthorizationError("Students can only access their own analytics.")
            return
        if role == "teacher":
            if not self.supabase.is_teacher_authorized_for_student(
                current_user["id"], target_student_id
            ):
                raise AuthorizationError(
                    "Teachers can only view analytics for students in their authorized classes."
                )

    def get_student_analytics(
        self, target_student_id: str, current_user: Dict[str, Any]
    ) -> StudentAnalyticsResponse:
        self._authorize_target_student(target_student_id, current_user)

        rows = self.supabase.select(
            "evaluation_results",
            {
                "student_id": f"eq.{target_student_id}",
                "order": "created_at.asc",
                "select": "*",
            },
        )

        total = len(rows)
        has_sufficient = total >= MIN_EVALUATIONS_THRESHOLD
        if total == 0:
            return StudentAnalyticsResponse(
                student_id=target_student_id,
                total_evaluations=0,
                has_sufficient_data=False,
                minimum_data_threshold=MIN_EVALUATIONS_THRESHOLD,
                average_percentage=0.0,
                trend_delta=0.0,
                weak_subjects=[],
                strong_subjects=[],
                weak_topics=[],
                strong_topics=[],
                repeated_mistakes=[],
                subject_averages=[],
                topic_averages=[],
                summary_insight="No examination evaluations found yet. Complete at least 3 assessments to unlock trend and weakness analysis.",
                recommendations=[],
                exam_history=[],
                notice=f"Minimum {MIN_EVALUATIONS_THRESHOLD} evaluated examinations required for reliable weakness detection.",
            )

        percentages = [float(r.get("percentage", 0.0)) for r in rows]
        overall_avg = round(sum(percentages) / total, 2)
        trend_delta = (
            round(percentages[-1] - percentages[-2], 2) if total >= 2 else 0.0
        )

        by_subject: Dict[str, List[float]] = defaultdict(list)
        by_topic: Dict[tuple[str, str], List[float]] = defaultdict(list)
        mistake_counter: Counter[str] = Counter()

        for r in rows:
            subj = r.get("subject", "General")
            topic = r.get("topic", "General")
            pct = float(r.get("percentage", 0.0))
            by_subject[subj].append(pct)
            by_topic[(subj, topic)].append(pct)
            for pt in (r.get("missing_points") or []) + (r.get("incorrect_points") or []):
                if isinstance(pt, str) and pt.strip():
                    mistake_counter[pt.strip()] += 1

        subject_items = [
            SubjectAnalyticsItem(
                subject=subj,
                average_percentage=round(sum(vals) / len(vals), 2),
                attempts=len(vals),
                status=_classify_mastery(sum(vals) / len(vals)),
            )
            for subj, vals in sorted(by_subject.items())
        ]

        topic_items = [
            TopicAnalyticsItem(
                subject=subj,
                topic=topic,
                average_percentage=round(sum(vals) / len(vals), 2),
                attempts=len(vals),
                status=_classify_mastery(sum(vals) / len(vals)),
            )
            for (subj, topic), vals in sorted(by_topic.items())
        ]

        strong_subjects = [s.subject for s in subject_items if s.status == "strong"]
        weak_subjects = [s.subject for s in subject_items if s.status == "weak"]
        strong_topics = [t.topic for t in topic_items if t.status == "strong"]
        weak_topics = [t.topic for t in topic_items if t.status == "weak"]
        repeated_mistakes = [m for m, cnt in mistake_counter.most_common(5) if cnt >= 2]

        recommendations: List[RecommendationItem] = []
        for t in sorted(topic_items, key=lambda x: x.average_percentage):
            if t.average_percentage < 75.0:
                priority = "high" if t.average_percentage < 60.0 else "medium"
                recommendations.append(
                    RecommendationItem(
                        topic=t.topic,
                        priority=priority,
                        reason=f"Average score in {t.topic} ({t.subject}) is {t.average_percentage}% across {t.attempts} assessment(s).",
                        suggested_practice=f"Review worked examples in {t.topic} and complete a targeted 5-question practice set.",
                        estimated_minutes=50 if priority == "high" else 35,
                    )
                )

        if strong_subjects and weak_topics:
            summary_insight = (
                f"Your performance in {', '.join(strong_subjects)} is strong, "
                f"but you need additional practice in {', '.join(weak_topics[:3])}."
            )
        elif weak_topics:
            summary_insight = (
                f"Focus your next study sessions on {', '.join(weak_topics[:3])} "
                "to lift your overall examination average."
            )
        else:
            summary_insight = (
                f"Consistent performance at {overall_avg}% average across {total} evaluated examination(s)."
            )

        notice = (
            None
            if has_sufficient
            else f"Preliminary analysis based on {total} evaluation(s). Complete at least {MIN_EVALUATIONS_THRESHOLD} for higher confidence."
        )

        exam_history = [
            {
                "id": r.get("id"),
                "subject": r.get("subject"),
                "topic": r.get("topic"),
                "percentage": float(r.get("percentage", 0.0)),
                "grade": r.get("grade"),
                "evaluation_status": r.get("evaluation_status"),
                "created_at": r.get("created_at"),
            }
            for r in rows
        ]

        return StudentAnalyticsResponse(
            student_id=target_student_id,
            total_evaluations=total,
            has_sufficient_data=has_sufficient,
            minimum_data_threshold=MIN_EVALUATIONS_THRESHOLD,
            average_percentage=overall_avg,
            trend_delta=trend_delta,
            weak_subjects=weak_subjects,
            strong_subjects=strong_subjects,
            weak_topics=weak_topics,
            strong_topics=strong_topics,
            repeated_mistakes=repeated_mistakes,
            subject_averages=subject_items,
            topic_averages=topic_items,
            summary_insight=summary_insight,
            recommendations=recommendations,
            exam_history=exam_history,
            notice=notice,
        )


def get_analytics_service(
    supabase: SupabaseService = Depends(get_supabase_service),
) -> AnalyticsService:
    return AnalyticsService(supabase=supabase)
