"""
BPVision — Health Score Calculator
=====================================
Computes a composite 0-100 health score for a patient's BP management.

Score components
----------------
- bp_control    (40 pts) : % readings in Normal or Elevated range (not hypertension)
- consistency   (25 pts) : regularity of taking readings (expected: ≥ 1/day)
- trend         (20 pts) : improving or stable trend over last 30 days
- pulse_health  (15 pts) : % readings with normal pulse (50-100 bpm)

Grade mapping
-------------
  90-100  → A  (Excellent)
  75-89   → B  (Good)
  60-74   → C  (Fair)
  45-59   → D  (Poor)
  0-44    → F  (Needs Attention)
"""

from __future__ import annotations

import logging
import math
from datetime import datetime, timedelta
from typing import Optional

import numpy as np

logger = logging.getLogger("bpvision.analytics.health_score")

# BP ranges: readings ≤ Stage 0 (Normal/Elevated) count as "controlled"
CONTROLLED_SYS_MAX = 129
CONTROLLED_DIA_MAX = 89


def calculate_health_score(
    readings: list[dict],
    medications: Optional[list[dict]] = None,
    lifestyle: Optional[dict] = None,
) -> dict:
    """
    Compute a comprehensive health score for BP management.

    Parameters
    ----------
    readings : list[dict]
        BP readings, each with: systolic, diastolic, timestamp, [pulse].
    medications : list[dict], optional
        Medication adherence records (unused in v1 but accepted for API compat).
    lifestyle : dict, optional
        Lifestyle flags e.g. {"non_smoker": True, "exercises": True} (unused in v1).

    Returns
    -------
    dict:
        total       – int 0-100
        grade       – str "A" / "B" / "C" / "D" / "F"
        description – str  human-readable summary
        breakdown   – dict  {bp_control, consistency, trend, pulse_health}
        recommendations – list[str]
    """
    if not readings:
        return {
            "total": 0,
            "grade": "F",
            "description": "No readings available to calculate a health score.",
            "breakdown": {
                "bp_control": {"score": 0, "max": 40, "detail": "No data"},
                "consistency": {"score": 0, "max": 25, "detail": "No data"},
                "trend": {"score": 0, "max": 20, "detail": "No data"},
                "pulse_health": {"score": 0, "max": 15, "detail": "No data"},
            },
            "recommendations": ["Start recording your blood pressure readings regularly."],
        }

    sorted_r = sorted(readings, key=lambda r: r.get("timestamp", ""))
    last_30 = _last_n_days(sorted_r, 30)

    bp_score, bp_detail = _bp_control_score(last_30 or sorted_r)
    cons_score, cons_detail = _consistency_score(sorted_r)
    trend_score, trend_detail = _trend_score(last_30 or sorted_r)
    pulse_score, pulse_detail = _pulse_health_score(sorted_r)

    total = bp_score + cons_score + trend_score + pulse_score
    grade = _grade(total)
    description = _description(total, grade)
    recommendations = _recommendations(bp_score, cons_score, trend_score, pulse_score)

    logger.info(
        "Health score: %d/100 (%s) | BP=%d, Cons=%d, Trend=%d, Pulse=%d",
        total, grade, bp_score, cons_score, trend_score, pulse_score,
    )

    return {
        "total": total,
        "grade": grade,
        "description": description,
        "breakdown": {
            "bp_control": {"score": bp_score, "max": 40, "detail": bp_detail},
            "consistency": {"score": cons_score, "max": 25, "detail": cons_detail},
            "trend": {"score": trend_score, "max": 20, "detail": trend_detail},
            "pulse_health": {"score": pulse_score, "max": 15, "detail": pulse_detail},
        },
        "recommendations": recommendations,
    }


# ── Component Calculators ─────────────────────────────────────────────────────

def _bp_control_score(readings: list[dict]) -> tuple[int, str]:
    """40 pts: % readings with SYS ≤ 129 AND DIA ≤ 89 (Normal/Elevated range)."""
    if not readings:
        return 0, "No readings."
    controlled = [
        r for r in readings
        if r["systolic"] <= CONTROLLED_SYS_MAX and r["diastolic"] <= CONTROLLED_DIA_MAX
    ]
    pct = len(controlled) / len(readings)
    score = round(pct * 40)
    return score, f"{pct*100:.0f}% of readings within controlled range ({len(controlled)}/{len(readings)})."


def _consistency_score(readings: list[dict]) -> tuple[int, str]:
    """
    25 pts: regularity of taking readings.
    Full score if ≥ 1 reading per day over the tracked period.
    """
    if len(readings) < 2:
        return 5, "Too few readings for consistency analysis."

    try:
        ts = sorted([datetime.fromisoformat(r["timestamp"]) for r in readings])
    except Exception:
        return 10, "Could not parse timestamps."

    period_days = max((ts[-1] - ts[0]).days, 1)
    readings_per_day = len(readings) / period_days
    # Full marks at ≥ 1 reading/day; partial below; capped
    ratio = min(readings_per_day, 1.0)   # Don't reward more than 1/day
    score = round(ratio * 25)
    return score, (
        f"{len(readings)} readings over {period_days} days "
        f"({readings_per_day:.2f} readings/day)."
    )


def _trend_score(readings: list[dict]) -> tuple[int, str]:
    """
    20 pts: improving or stable trend.
    Improving (slope < -0.3): 20 pts
    Stable    (-0.3 ≤ slope ≤ 0.3): 15 pts
    Worsening (slope > 0.3): scaled down
    """
    if len(readings) < 3:
        return 10, "Insufficient readings for trend analysis."

    try:
        ts = [datetime.fromisoformat(r["timestamp"]) for r in readings]
    except Exception:
        return 10, "Cannot parse timestamps."

    t0 = ts[0]
    days = np.array([(t - t0).total_seconds() / 86400 for t in ts])
    sys_vals = np.array([r["systolic"] for r in readings], dtype=float)

    x = days - days.mean()
    y = sys_vals - sys_vals.mean()
    slope = float(np.dot(x, y) / (np.dot(x, x) + 1e-9))

    if slope <= -0.3:
        score, label = 20, "improving"
    elif slope <= 0.3:
        score, label = 15, "stable"
    elif slope <= 1.0:
        score, label = 8, "slightly worsening"
    else:
        score, label = max(0, 20 - int(slope * 5)), "worsening"

    score = max(0, min(20, score))
    return score, f"SYS trend is {label} ({slope:+.2f} mmHg/day)."


def _pulse_health_score(readings: list[dict]) -> tuple[int, str]:
    """15 pts: % readings with pulse 50-100 bpm."""
    pulse_readings = [r for r in readings if r.get("pulse")]
    if not pulse_readings:
        return 8, "No pulse readings available; partial credit awarded."

    normal = [r for r in pulse_readings if 50 <= r["pulse"] <= 100]
    pct = len(normal) / len(pulse_readings)
    score = round(pct * 15)
    return score, f"{pct*100:.0f}% of pulse readings are in normal range ({len(normal)}/{len(pulse_readings)})."


# ── Helpers ───────────────────────────────────────────────────────────────────

def _last_n_days(readings: list[dict], days: int) -> list[dict]:
    if not readings:
        return []
    try:
        cutoff = datetime.fromisoformat(readings[-1]["timestamp"]) - timedelta(days=days)
        return [r for r in readings if datetime.fromisoformat(r["timestamp"]) >= cutoff]
    except Exception:
        return readings


def _grade(total: int) -> str:
    if total >= 90:
        return "A"
    if total >= 75:
        return "B"
    if total >= 60:
        return "C"
    if total >= 45:
        return "D"
    return "F"


def _description(total: int, grade: str) -> str:
    labels = {
        "A": "Excellent — your blood pressure management is outstanding!",
        "B": "Good — you're doing well. Keep up the healthy habits.",
        "C": "Fair — there's room for improvement. Consider consulting your doctor.",
        "D": "Poor — your blood pressure needs more attention. Please see your doctor.",
        "F": "Needs Attention — your blood pressure management requires immediate review.",
    }
    return f"Health Score: {total}/100 ({grade}). {labels.get(grade, '')}".strip()


def _recommendations(bp: int, cons: int, trend: int, pulse: int) -> list[str]:
    recs = []
    if bp < 28:
        recs.append("Work on controlling blood pressure — consider dietary changes (DASH diet, less sodium).")
    if cons < 18:
        recs.append("Take readings more regularly — aim for at least once daily.")
    if trend < 12:
        recs.append("Your blood pressure trend is worsening — consult your healthcare provider.")
    if pulse < 10:
        recs.append("Monitor your heart rate — irregular or high/low pulse should be discussed with a doctor.")
    if not recs:
        recs.append("Great job! Continue your current healthy routine and keep monitoring regularly.")
    recs.append(
        "Reminder: These scores are for informational purposes only and do not replace "
        "professional medical advice. Please consult your healthcare provider for personalised guidance."
    )
    return recs
