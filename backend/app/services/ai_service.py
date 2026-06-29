from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.reading_repository import ReadingRepository
from app.schemas.ai import (
    InsightsResponse,
    InsightItem,
    RisksResponse,
    RiskItem,
    RecommendationsResponse,
    RecommendationItem,
    HealthScoreResponse,
    HealthScoreBreakdown,
    ChatRequest,
    ChatResponse,
)


class AIService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = ReadingRepository(db)

    async def get_insights(self, user_id: int, days: int = 30) -> InsightsResponse:
        now = datetime.now(timezone.utc)
        date_from = now - timedelta(days=days)
        readings = await self.repo.get_readings_in_range(user_id, date_from, now)
        prev_from = date_from - timedelta(days=days)
        prev_readings = await self.repo.get_readings_in_range(user_id, prev_from, date_from)

        insights: List[InsightItem] = []

        if not readings:
            insights.append(InsightItem(
                category="data",
                title="No readings available",
                description="Start logging your blood pressure readings to get AI-powered insights.",
                severity="info",
            ))
            return InsightsResponse(insights=insights, generated_at=now.isoformat(), period_days=days)

        avg_sys = sum(r.systolic for r in readings) / len(readings)
        avg_dia = sum(r.diastolic for r in readings) / len(readings)

        # Month-over-month comparison
        if prev_readings:
            prev_sys = sum(r.systolic for r in prev_readings) / len(prev_readings)
            diff = avg_sys - prev_sys
            direction = "increased" if diff > 0 else "decreased"
            severity = "warning" if abs(diff) > 5 else "info"
            insights.append(InsightItem(
                category="trend",
                title=f"Systolic BP {direction} this period",
                description=f"Your average systolic has {direction} by {abs(diff):.1f} mmHg "
                            f"compared to the previous {days} days (was {prev_sys:.1f}, now {avg_sys:.1f} mmHg).",
                severity=severity,
            ))

        # Morning vs evening hypertension
        morning = [r for r in readings if 5 <= r.recorded_at.hour <= 11]
        evening = [r for r in readings if 17 <= r.recorded_at.hour <= 22]
        if morning and evening:
            morn_sys = sum(r.systolic for r in morning) / len(morning)
            eve_sys = sum(r.systolic for r in evening) / len(evening)
            if morn_sys > eve_sys + 5:
                insights.append(InsightItem(
                    category="pattern",
                    title="Morning hypertension pattern detected",
                    description=f"You tend to have higher readings in the morning ({morn_sys:.1f} mmHg) "
                                f"compared to the evening ({eve_sys:.1f} mmHg). "
                                "Consider discussing morning surge with your doctor.",
                    severity="warning",
                ))
            elif eve_sys > morn_sys + 5:
                insights.append(InsightItem(
                    category="pattern",
                    title="Evening hypertension pattern detected",
                    description=f"Your evening readings ({eve_sys:.1f} mmHg) are notably higher than "
                                f"morning readings ({morn_sys:.1f} mmHg).",
                    severity="warning",
                ))

        # Overall trend (improving/worsening/stable)
        first_half = readings[: len(readings) // 2]
        second_half = readings[len(readings) // 2 :]
        if first_half and second_half:
            avg_first = sum(r.systolic for r in first_half) / len(first_half)
            avg_second = sum(r.systolic for r in second_half) / len(second_half)
            diff_trend = avg_second - avg_first
            if diff_trend < -3:
                trend_word, sev = "improving", "info"
            elif diff_trend > 3:
                trend_word, sev = "worsening", "warning"
            else:
                trend_word, sev = "stable", "info"
            insights.append(InsightItem(
                category="trend",
                title=f"Blood pressure trend: {trend_word}",
                description=f"Your blood pressure has been {trend_word} over the past {days} days.",
                severity=sev,
            ))

        # Crisis readings
        crisis_count = sum(1 for r in readings if r.status == "hypertensive_crisis")
        if crisis_count > 0:
            insights.append(InsightItem(
                category="alert",
                title="Hypertensive crisis readings detected",
                description=f"You had {crisis_count} reading(s) in the hypertensive crisis range (>180/120) "
                            f"in the past {days} days. Seek immediate medical attention if symptomatic.",
                severity="critical",
            ))

        # Consistency
        unique_days = len({r.recorded_at.date() for r in readings})
        consistency_pct = round(unique_days / days * 100)
        insights.append(InsightItem(
            category="consistency",
            title=f"Logged readings on {consistency_pct}% of days",
            description=f"You recorded readings on {unique_days} out of {days} days. "
                        "Daily monitoring provides the most accurate picture of your health.",
            severity="info" if consistency_pct >= 50 else "warning",
        ))

        return InsightsResponse(
            insights=insights,
            generated_at=now.isoformat(),
            period_days=days,
        )

    async def get_risks(self, user_id: int) -> RisksResponse:
        now = datetime.now(timezone.utc)
        readings = await self.repo.get_readings_in_range(user_id, now - timedelta(days=30), now)
        risks: List[RiskItem] = []
        overall_score = 0.0

        if not readings:
            return RisksResponse(overall_risk_score=0, risks=[])

        avg_sys = sum(r.systolic for r in readings) / len(readings)
        avg_dia = sum(r.diastolic for r in readings) / len(readings)

        # Hypertension risk
        if avg_sys >= 140 or avg_dia >= 90:
            bp_score = min(100, (avg_sys - 120) * 2)
            risks.append(RiskItem(
                risk_name="Hypertension",
                risk_score=round(bp_score, 1),
                level="high" if bp_score > 60 else "moderate",
                description=f"Your average blood pressure ({avg_sys:.0f}/{avg_dia:.0f} mmHg) "
                            "is in the hypertensive range.",
                recommendation="Consult your doctor and consider lifestyle modifications.",
            ))
            overall_score = max(overall_score, bp_score)
        elif avg_sys >= 130:
            risks.append(RiskItem(
                risk_name="Stage 1 Hypertension",
                risk_score=40.0,
                level="moderate",
                description=f"Average BP {avg_sys:.0f}/{avg_dia:.0f} mmHg is in Stage 1 hypertension.",
                recommendation="Diet changes, exercise, and increased monitoring recommended.",
            ))
            overall_score = max(overall_score, 40.0)

        # Variability risk
        sys_values = [r.systolic for r in readings]
        if len(sys_values) > 3:
            import statistics
            sys_std = statistics.stdev(sys_values)
            if sys_std > 15:
                var_score = min(100, sys_std * 3)
                risks.append(RiskItem(
                    risk_name="High BP Variability",
                    risk_score=round(var_score, 1),
                    level="high" if var_score > 60 else "moderate",
                    description=f"Your systolic BP varies significantly (std dev: {sys_std:.1f} mmHg). "
                                "High variability is an independent cardiovascular risk factor.",
                    recommendation="Consistent medication timing and lifestyle routine may reduce variability.",
                ))
                overall_score = max(overall_score, var_score)

        # Hypotension risk
        hypo_count = sum(1 for r in readings if r.status == "hypotension")
        if hypo_count > 0:
            hypo_score = min(100, hypo_count * 10)
            risks.append(RiskItem(
                risk_name="Hypotension Episodes",
                risk_score=round(hypo_score, 1),
                level="moderate" if hypo_score < 50 else "high",
                description=f"{hypo_count} reading(s) showed low blood pressure (<90/60 mmHg).",
                recommendation="Monitor for symptoms like dizziness. Stay hydrated and discuss with your doctor.",
            ))
            overall_score = max(overall_score, hypo_score)

        if not risks:
            risks.append(RiskItem(
                risk_name="Overall Cardiovascular Risk",
                risk_score=10.0,
                level="low",
                description="Your blood pressure readings are within normal or manageable ranges.",
                recommendation="Continue maintaining healthy lifestyle habits.",
            ))
            overall_score = 10.0

        return RisksResponse(
            overall_risk_score=round(overall_score, 1),
            risks=risks,
        )

    async def get_recommendations(self, user_id: int) -> RecommendationsResponse:
        now = datetime.now(timezone.utc)
        readings = await self.repo.get_readings_in_range(user_id, now - timedelta(days=30), now)
        recs: List[RecommendationItem] = []

        if not readings:
            recs.append(RecommendationItem(
                category="monitoring",
                priority="high",
                title="Start monitoring your blood pressure",
                description="Regular readings are essential for managing cardiovascular health.",
                action="Log a blood pressure reading today using the + button.",
            ))
            return RecommendationsResponse(recommendations=recs)

        avg_sys = sum(r.systolic for r in readings) / len(readings)

        if avg_sys >= 130:
            recs.append(RecommendationItem(
                category="diet",
                priority="high",
                title="Reduce sodium intake",
                description="High sodium is strongly linked to elevated blood pressure. "
                            "Target <1500mg/day for hypertension management.",
                action="Track sodium in lifestyle entries and aim for <1500mg daily.",
            ))
            recs.append(RecommendationItem(
                category="exercise",
                priority="high",
                title="Increase aerobic activity",
                description="30 minutes of moderate exercise 5 days/week can lower systolic BP by 5-8 mmHg.",
                action="Start with a 20-minute daily walk and log it in lifestyle tracking.",
            ))

        recs.append(RecommendationItem(
            category="sleep",
            priority="medium",
            title="Maintain 7-9 hours of sleep",
            description="Poor sleep quality is associated with higher blood pressure readings.",
            action="Log your sleep hours in lifestyle entries to identify patterns.",
        ))
        recs.append(RecommendationItem(
            category="monitoring",
            priority="medium",
            title="Measure at consistent times",
            description="Take readings at the same time each day (morning before medication, evening before bed).",
            action="Set daily reminders for 7 AM and 9 PM measurements.",
        ))
        recs.append(RecommendationItem(
            category="lifestyle",
            priority="low",
            title="Limit caffeine and alcohol",
            description="Both can temporarily raise BP. Track intake in lifestyle entries.",
            action="Log caffeine and alcohol consumption to identify correlation with your readings.",
        ))

        return RecommendationsResponse(recommendations=recs)

    async def get_health_score(self, user_id: int) -> HealthScoreResponse:
        now = datetime.now(timezone.utc)
        readings_30d = await self.repo.get_readings_in_range(user_id, now - timedelta(days=30), now)

        if not readings_30d:
            return HealthScoreResponse(
                score=0,
                grade="F",
                breakdown=HealthScoreBreakdown(
                    bp_stability_score=0, consistency_score=0, trend_score=0, pulse_score=0
                ),
                interpretation="No data available. Start logging readings to get your health score.",
            )

        # BP Stability Score (40%): % of readings in normal or elevated (not hypertensive)
        normal_statuses = {"normal", "elevated"}
        good_count = sum(1 for r in readings_30d if r.status in normal_statuses)
        bp_stability = (good_count / len(readings_30d)) * 100

        # Consistency Score (25%): unique days / 30
        unique_days = len({r.recorded_at.date() for r in readings_30d})
        consistency = min(100, (unique_days / 30) * 100)

        # Trend Score (20%): is BP improving?
        first_half = readings_30d[: len(readings_30d) // 2]
        second_half = readings_30d[len(readings_30d) // 2 :]
        trend_score = 50.0  # neutral
        if first_half and second_half:
            avg_first = sum(r.systolic for r in first_half) / len(first_half)
            avg_second = sum(r.systolic for r in second_half) / len(second_half)
            diff = avg_first - avg_second  # positive = improving
            trend_score = max(0, min(100, 50 + diff * 3))

        # Pulse Score (15%): how many pulses in 60-100 bpm
        pulse_readings = [r.pulse for r in readings_30d if r.pulse is not None]
        if pulse_readings:
            normal_pulse = sum(1 for p in pulse_readings if 60 <= p <= 100)
            pulse_score = (normal_pulse / len(pulse_readings)) * 100
        else:
            pulse_score = 70.0  # default

        total = (
            bp_stability * 0.40
            + consistency * 0.25
            + trend_score * 0.20
            + pulse_score * 0.15
        )
        total = round(total, 1)

        if total >= 90:
            grade = "A"
            interpretation = "Excellent! Your blood pressure management is outstanding."
        elif total >= 75:
            grade = "B"
            interpretation = "Good blood pressure control with room for minor improvements."
        elif total >= 60:
            grade = "C"
            interpretation = "Fair control. Consider lifestyle adjustments and consult your doctor."
        elif total >= 40:
            grade = "D"
            interpretation = "Poor control. Immediate attention and medical consultation recommended."
        else:
            grade = "F"
            interpretation = "Critical. Please seek medical attention immediately."

        return HealthScoreResponse(
            score=total,
            grade=grade,
            breakdown=HealthScoreBreakdown(
                bp_stability_score=round(bp_stability, 1),
                consistency_score=round(consistency, 1),
                trend_score=round(trend_score, 1),
                pulse_score=round(pulse_score, 1),
            ),
            interpretation=interpretation,
        )

    async def chat(self, user_id: int, request: ChatRequest) -> ChatResponse:
        """Template-based intelligent chat assistant."""
        msg = request.message.lower()
        now = datetime.now(timezone.utc)

        # Intent detection
        intent = "general"
        if any(w in msg for w in ["highest", "maximum", "worst", "peak"]):
            intent = "highest_reading"
        elif any(w in msg for w in ["compare", "last month", "previous", "difference"]):
            intent = "compare_months"
        elif any(w in msg for w in ["recommend", "advice", "tip", "improve", "what should"]):
            intent = "recommendations"
        elif any(w in msg for w in ["explain", "what is", "what does", "mean", "normal"]):
            intent = "explain_reading"
        elif any(w in msg for w in ["week", "weekly", "summary", "7 day"]):
            intent = "weekly_summary"
        elif any(w in msg for w in ["score", "health score", "grade"]):
            intent = "health_score"

        readings_30d = await self.repo.get_readings_in_range(user_id, now - timedelta(days=30), now)
        readings_7d = await self.repo.get_readings_in_range(user_id, now - timedelta(days=7), now)
        all_readings = await self.repo.get_all_readings_ordered(user_id)

        if intent == "highest_reading" and all_readings:
            highest = max(all_readings, key=lambda r: r.systolic)
            reply = (
                f"Your highest recorded blood pressure was **{highest.systolic}/{highest.diastolic} mmHg** "
                f"(pulse: {highest.pulse or 'N/A'} bpm), recorded on "
                f"{highest.recorded_at.strftime('%B %d, %Y at %H:%M')}. "
                f"This was classified as **{highest.status.replace('_', ' ').title()}**."
            )
            suggestions = ["Show me my lowest reading", "What's my average this month?"]

        elif intent == "compare_months" and readings_30d:
            prev_start = now - timedelta(days=60)
            prev_end = now - timedelta(days=30)
            prev = await self.repo.get_readings_in_range(user_id, prev_start, prev_end)
            curr_avg = sum(r.systolic for r in readings_30d) / len(readings_30d)
            if prev:
                prev_avg = sum(r.systolic for r in prev) / len(prev)
                diff = curr_avg - prev_avg
                direction = "higher" if diff > 0 else "lower"
                reply = (
                    f"This month your average systolic is **{curr_avg:.1f} mmHg**, "
                    f"which is **{abs(diff):.1f} mmHg {direction}** than last month ({prev_avg:.1f} mmHg). "
                )
                if abs(diff) > 10:
                    reply += "This is a significant change — consider discussing with your doctor."
                else:
                    reply += "This is within normal variation."
            else:
                reply = f"Your average systolic this month is {curr_avg:.1f} mmHg. No previous month data to compare."
            suggestions = ["Show me my health score", "What are my risks?"]

        elif intent == "weekly_summary" and readings_7d:
            avg_sys = sum(r.systolic for r in readings_7d) / len(readings_7d)
            avg_dia = sum(r.diastolic for r in readings_7d) / len(readings_7d)
            crisis = sum(1 for r in readings_7d if r.status == "hypertensive_crisis")
            reply = (
                f"**7-Day Summary**: You took {len(readings_7d)} readings this week. "
                f"Average: **{avg_sys:.1f}/{avg_dia:.1f} mmHg**. "
            )
            if crisis:
                reply += f"⚠️ {crisis} reading(s) were in hypertensive crisis range. "
            readings_7d_filtered = [r for r in readings_7d if r.status == "normal"]
            pct_normal = len(readings_7d_filtered) / len(readings_7d) * 100
            reply += f"{pct_normal:.0f}% of readings were in the normal range."
            suggestions = ["Compare to last month", "What should I improve?"]

        elif intent == "explain_reading":
            reply = (
                "Blood pressure is measured in two numbers:\n\n"
                "- **Systolic** (top number): pressure when heart beats\n"
                "- **Diastolic** (bottom number): pressure when heart rests\n\n"
                "**ACC/AHA 2017 Classification:**\n"
                "- Normal: <120/80 mmHg\n"
                "- Elevated: 120-129/<80 mmHg\n"
                "- Stage 1: 130-139/80-89 mmHg\n"
                "- Stage 2: ≥140/≥90 mmHg\n"
                "- Crisis: >180/>120 mmHg (seek emergency care)\n"
                "- Hypotension: <90/60 mmHg"
            )
            suggestions = ["What's my current status?", "Show me recommendations"]

        elif intent == "recommendations":
            recs_resp = await self.get_recommendations(user_id)
            top = recs_resp.recommendations[:3]
            reply = "Here are my top recommendations for you:\n\n"
            for i, rec in enumerate(top, 1):
                reply += f"{i}. **{rec.title}** — {rec.description}\n"
            suggestions = ["Tell me about my health score", "What are my risks?"]

        elif intent == "health_score":
            score_resp = await self.get_health_score(user_id)
            reply = (
                f"Your current health score is **{score_resp.score}/100** (Grade: **{score_resp.grade}**). "
                f"\n\n{score_resp.interpretation}\n\n"
                f"Breakdown:\n"
                f"- BP Stability: {score_resp.breakdown.bp_stability_score:.0f}/100\n"
                f"- Consistency: {score_resp.breakdown.consistency_score:.0f}/100\n"
                f"- Trend: {score_resp.breakdown.trend_score:.0f}/100\n"
                f"- Pulse: {score_resp.breakdown.pulse_score:.0f}/100"
            )
            suggestions = ["What should I improve?", "Show me my risks"]

        else:
            if readings_30d:
                avg_sys = sum(r.systolic for r in readings_30d) / len(readings_30d)
                avg_dia = sum(r.diastolic for r in readings_30d) / len(readings_30d)
                reply = (
                    f"I'm your BPVision AI assistant! Your 30-day average is **{avg_sys:.1f}/{avg_dia:.1f} mmHg** "
                    f"from {len(readings_30d)} readings. What would you like to know?"
                )
            else:
                reply = (
                    "Hello! I'm your BPVision AI assistant. "
                    "Start logging blood pressure readings to get personalized insights. What can I help you with?"
                )
            suggestions = ["Show my weekly summary", "What's my health score?", "Explain blood pressure categories"]

        return ChatResponse(reply=reply, intent=intent, suggestions=suggestions)
