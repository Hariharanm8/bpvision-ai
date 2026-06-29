"""
BPVision — Insight Templates
==============================
All template strings for the NLG engine, centralised here for easy
localisation, A/B testing, or editorial updates.

Templates use Python .format() placeholders.
"""

from __future__ import annotations

MEDICAL_DISCLAIMER = (
    "\n\n⚠️ These insights are for informational purposes only and do not constitute "
    "medical advice. Please consult your healthcare provider for medical guidance."
)


class InsightTemplates:
    """
    Template library for BP health insights.

    All templates are class attributes (str) or small dicts for variants.
    Access via InsightTemplates.<category>.
    """

    # ── Trend Insights ────────────────────────────────────────────────────────
    TREND_INCREASE = (
        "📈 Your systolic blood pressure has increased by {delta:.0f} mmHg "
        "compared to last {period}. Current average: {current:.0f} mmHg vs {previous:.0f} mmHg."
    )
    TREND_DECREASE = (
        "📉 Your systolic blood pressure has decreased by {delta:.0f} mmHg "
        "compared to last {period}. Current average: {current:.0f} mmHg vs {previous:.0f} mmHg. "
        "This is a positive sign!"
    )
    TREND_STABLE = (
        "➡️ Your blood pressure has remained relatively stable over the past {period}. "
        "Average: {current:.0f}/{current_dia:.0f} mmHg."
    )

    # ── Pattern Insights ───────────────────────────────────────────────────────
    PATTERN_HIGH_TOD = (
        "🕐 You tend to record higher blood pressure in the {time_of_day}. "
        "Your average SYS during this time is {avg_sys:.0f} mmHg."
    )
    PATTERN_LOW_TOD = (
        "🕐 Your blood pressure readings are typically lower in the {time_of_day}. "
        "Consider timing your medication or relaxation activities for maximum benefit."
    )
    PATTERN_WEEKDAY = (
        "📅 Your blood pressure tends to be higher on {weekday}s "
        "(average {avg_sys:.0f}/{avg_dia:.0f} mmHg). "
        "Consider what might be causing this pattern."
    )

    # ── Stability Insights ─────────────────────────────────────────────────────
    STABILITY_VERY_STABLE = (
        "✅ Your readings have been very stable this {period} "
        "(variability: {cv:.1f}%). Consistent readings are a great sign!"
    )
    STABILITY_MODERATE = (
        "📊 Your readings have been moderately variable this {period} "
        "(variability: {cv:.1f}%). Try to measure at the same time each day."
    )
    STABILITY_HIGH = (
        "⚠️ Your readings have been quite variable this {period} "
        "(variability: {cv:.1f}%). High variability may indicate stress, "
        "inconsistent measurement conditions, or medication timing issues."
    )

    # ── Achievement Insights ───────────────────────────────────────────────────
    ACHIEVEMENT_NORMAL_PCT = (
        "🎉 Great news! {pct:.0f}% of your readings this {period} were in the "
        "normal range (< 120/80 mmHg). Excellent blood pressure management!"
    )
    ACHIEVEMENT_STREAK = (
        "🏆 You've been consistently taking readings for {days} days in a row. "
        "Regularity is key to understanding your blood pressure patterns!"
    )
    ACHIEVEMENT_IMPROVEMENT = (
        "⭐ Your average blood pressure has improved by {delta:.0f} mmHg compared "
        "to the previous {period}. Keep up the great work!"
    )

    # ── Warning Insights ───────────────────────────────────────────────────────
    WARNING_CONSECUTIVE_HIGH = (
        "⚠️ Your systolic has been above {threshold} mmHg for {n} consecutive "
        "reading(s). Please consult your doctor if this pattern continues."
    )
    WARNING_SPIKE = (
        "🚨 Your reading of {sys}/{dia} mmHg on {date} was significantly higher "
        "than your recent average. Please note this reading and discuss with your doctor."
    )
    WARNING_CRISIS = (
        "🚨 URGENT: Your reading of {sys}/{dia} mmHg may indicate a hypertensive crisis. "
        "Please seek emergency medical care immediately if you are experiencing symptoms "
        "such as severe headache, chest pain, or shortness of breath."
    )
    WARNING_GAP = (
        "📵 You haven't taken a reading in {days} days. Regular monitoring is important "
        "for tracking your blood pressure trends."
    )
    WARNING_HYPOTENSION = (
        "⚠️ Your reading of {sys}/{dia} mmHg is below normal (low blood pressure). "
        "If you're experiencing dizziness, fainting, or weakness, contact your doctor."
    )

    # ── Comparison Insights ────────────────────────────────────────────────────
    COMPARISON_BETTER = (
        "📊 This {period} your average blood pressure ({current_sys:.0f}/{current_dia:.0f} mmHg) "
        "is better than last {period} ({prev_sys:.0f}/{prev_dia:.0f} mmHg) by {delta:.0f} mmHg. "
        "You're making progress!"
    )
    COMPARISON_WORSE = (
        "📊 This {period} your average blood pressure ({current_sys:.0f}/{current_dia:.0f} mmHg) "
        "is higher than last {period} ({prev_sys:.0f}/{prev_dia:.0f} mmHg) by {delta:.0f} mmHg. "
        "Consider reviewing your lifestyle habits."
    )
    COMPARISON_SAME = (
        "📊 Your average blood pressure this {period} ({current_sys:.0f}/{current_dia:.0f} mmHg) "
        "is similar to last {period} ({prev_sys:.0f}/{prev_dia:.0f} mmHg)."
    )

    # ── Morning Hypertension ───────────────────────────────────────────────────
    MORNING_HYPERTENSION = (
        "🌅 Your morning readings tend to be {diff:.0f} mmHg higher than your evening readings. "
        "This pattern, called morning hypertension, can increase cardiovascular risk. "
        "Discuss this with your doctor."
    )

    # ── Summary ───────────────────────────────────────────────────────────────
    WEEKLY_SUMMARY = (
        "📋 Week Summary: You took {count} readings this week. "
        "Average: {avg_sys:.0f}/{avg_dia:.0f} mmHg. "
        "Highest: {max_sys}/{max_dia} mmHg. "
        "Lowest: {min_sys}/{min_dia} mmHg."
    )

    # ── Motivation ────────────────────────────────────────────────────────────
    MOTIVATION_KEEP_GOING = (
        "💪 You're doing great with your blood pressure monitoring! "
        "Consistent tracking is one of the best things you can do for your heart health."
    )
    MOTIVATION_START = (
        "👋 Welcome to BPVision! Start tracking your blood pressure regularly to "
        "unlock personalised insights and trends."
    )

    DISCLAIMER = MEDICAL_DISCLAIMER
