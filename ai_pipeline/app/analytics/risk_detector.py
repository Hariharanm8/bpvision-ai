"""
BPVision — Risk Detector
==========================
Identifies clinically relevant risk patterns from historical BP readings.

Detected risks
--------------
1. frequent_hypertension  — > 50 % of last-30-day readings in Stage 1+
2. morning_hypertension   — Morning SYS consistently ≥ 10 mmHg above evening
3. nocturnal_hypertension — Night readings elevated (if available)
4. sudden_spike           — Any single reading > 30 mmHg above 30-day average
5. increasing_trend       — Linear SYS slope > 0.5 mmHg/day over 30 days
6. irregular_pulse        — > 10 % readings with pulse > 100 or < 50
7. reading_gaps           — Any gap > 7 days without a reading

Each risk is returned with:
    detected    : bool
    severity    : "low" | "medium" | "high" | "critical"
    score       : int 0-100
    description : str
    details     : dict  (extra context)
"""

from __future__ import annotations

import logging
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Optional

import numpy as np

logger = logging.getLogger("bpvision.analytics.risk_detector")

# Stage 1+ threshold
STAGE1_SYS = 130
STAGE1_DIA = 80


class RiskDetector:
    """
    Detects cardiovascular risk patterns in BP reading history.

    Usage
    -----
    >>> detector = RiskDetector()
    >>> risks = detector.detect(readings)
    >>> risks["frequent_hypertension"]["detected"]
    """

    def detect(self, readings: list[dict]) -> dict:
        """
        Run all risk detectors on the reading history.

        Parameters
        ----------
        readings : list[dict]
            Each reading must have: systolic, diastolic, timestamp.
            Optional: pulse, context.

        Returns
        -------
        dict  keyed by risk name, each value is a risk-result dict.
        """
        if not readings:
            return self._all_not_detected("Insufficient readings for risk analysis.")

        sorted_r = sorted(readings, key=lambda r: r.get("timestamp", ""))
        last_30 = self._last_n_days(sorted_r, 30)

        return {
            "frequent_hypertension": self._frequent_hypertension(last_30),
            "morning_hypertension":  self._morning_hypertension(sorted_r),
            "nocturnal_hypertension":self._nocturnal_hypertension(sorted_r),
            "sudden_spike":          self._sudden_spike(sorted_r, last_30),
            "increasing_trend":      self._increasing_trend(last_30),
            "irregular_pulse":       self._irregular_pulse(sorted_r),
            "reading_gaps":          self._reading_gaps(sorted_r),
        }

    def overall_risk_score(self, readings: list[dict]) -> dict:
        """
        Aggregate all risks into a single risk score (0-100).

        Returns
        -------
        dict: {score, level, detected_risks, description}
        """
        risks = self.detect(readings)
        weights = {
            "frequent_hypertension":   25,
            "morning_hypertension":    15,
            "nocturnal_hypertension":  10,
            "sudden_spike":            20,
            "increasing_trend":        15,
            "irregular_pulse":         10,
            "reading_gaps":             5,
        }
        total_weight = sum(weights.values())
        weighted_score = sum(
            risks[name].get("score", 0) * w
            for name, w in weights.items()
            if name in risks
        ) / total_weight

        score = round(weighted_score)
        detected = [name for name, r in risks.items() if r.get("detected")]

        if score >= 75:
            level = "critical"
        elif score >= 50:
            level = "high"
        elif score >= 25:
            level = "moderate"
        else:
            level = "low"

        return {
            "score": score,
            "level": level,
            "detected_risks": detected,
            "description": f"Overall cardiovascular risk level: {level.upper()} (score {score}/100).",
        }

    # ── Individual Risk Detectors ────────────────────────────────────────────

    @staticmethod
    def _frequent_hypertension(readings: list[dict]) -> dict:
        """More than 50 % of readings in last 30 days are Stage 1+ hypertension."""
        if not readings:
            return _risk(False, "low", 0, "No readings in last 30 days.", {})

        hyp = [
            r for r in readings
            if r["systolic"] >= STAGE1_SYS or r["diastolic"] >= STAGE1_DIA
        ]
        pct = len(hyp) / len(readings) * 100
        detected = pct > 50

        severity = "low"
        if pct > 80:
            severity = "high"
        elif pct > 60:
            severity = "medium"

        return _risk(
            detected, severity,
            score=int(pct),
            description=(
                f"{pct:.0f}% of your readings in the last 30 days were at Stage 1 hypertension or higher."
            ),
            details={"hypertension_count": len(hyp), "total_count": len(readings), "percentage": round(pct, 1)},
        )

    def _morning_hypertension(self, readings: list[dict]) -> dict:
        """Morning SYS consistently ≥ 10 mmHg above evening SYS."""
        morning = [r for r in readings if self._hour_bucket(r) == "morning"]
        evening = [r for r in readings if self._hour_bucket(r) == "evening"]

        if len(morning) < 3 or len(evening) < 3:
            return _risk(False, "low", 0, "Insufficient morning/evening readings.", {})

        avg_m = sum(r["systolic"] for r in morning) / len(morning)
        avg_e = sum(r["systolic"] for r in evening) / len(evening)
        diff = avg_m - avg_e
        detected = diff >= 10

        return _risk(
            detected,
            severity="medium" if detected else "low",
            score=min(100, int(max(0, diff) * 5)),
            description=(
                f"Morning SYS averages {diff:+.1f} mmHg {'above' if diff > 0 else 'below'} evening SYS."
            ),
            details={"morning_avg_sys": round(avg_m, 1), "evening_avg_sys": round(avg_e, 1), "difference": round(diff, 1)},
        )

    def _nocturnal_hypertension(self, readings: list[dict]) -> dict:
        """Night readings elevated (SYS ≥ 120 at night is considered nocturnal hypertension)."""
        night = [r for r in readings if self._hour_bucket(r) == "night"]

        if len(night) < 2:
            return _risk(False, "low", 0, "Insufficient night readings.", {})

        elevated = [r for r in night if r["systolic"] >= 120]
        pct = len(elevated) / len(night) * 100
        detected = pct > 50

        return _risk(
            detected,
            severity="medium" if detected else "low",
            score=int(pct),
            description=(
                f"{pct:.0f}% of night readings show elevated SYS (≥ 120 mmHg)."
            ),
            details={"night_reading_count": len(night), "elevated_count": len(elevated)},
        )

    def _sudden_spike(self, readings: list[dict], last_30: list[dict]) -> dict:
        """Any single reading > 30 mmHg above the 30-day average SYS."""
        if not last_30:
            return _risk(False, "low", 0, "No 30-day data for spike analysis.", {})

        avg_30 = sum(r["systolic"] for r in last_30) / len(last_30)
        spikes = [r for r in readings if r["systolic"] - avg_30 > 30]

        detected = len(spikes) > 0
        max_spike = max((r["systolic"] - avg_30 for r in spikes), default=0)

        return _risk(
            detected,
            severity="high" if max_spike > 50 else ("medium" if detected else "low"),
            score=min(100, int(max_spike * 2)),
            description=(
                f"{len(spikes)} reading(s) found with SYS more than 30 mmHg above 30-day average ({avg_30:.0f} mmHg)."
                if detected else "No sudden spikes detected."
            ),
            details={"spikes_found": len(spikes), "avg_30d_sys": round(avg_30, 1), "max_spike_diff": round(max_spike, 1)},
        )

    @staticmethod
    def _increasing_trend(readings: list[dict]) -> dict:
        """Linear SYS slope > 0.5 mmHg/day over last 30 days."""
        if len(readings) < 5:
            return _risk(False, "low", 0, "Insufficient data for trend analysis.", {})

        try:
            ts = [datetime.fromisoformat(r["timestamp"]) for r in readings]
        except Exception:
            return _risk(False, "low", 0, "Cannot parse timestamps.", {})

        t0 = ts[0]
        days = np.array([(t - t0).total_seconds() / 86400 for t in ts])
        sys_vals = np.array([r["systolic"] for r in readings], dtype=float)

        x = days - days.mean()
        y = sys_vals - sys_vals.mean()
        slope = float(np.dot(x, y) / (np.dot(x, x) + 1e-9))

        detected = slope > 0.5
        score = min(100, int(abs(slope) * 50))

        return _risk(
            detected,
            severity="high" if slope > 1.5 else ("medium" if detected else "low"),
            score=score,
            description=(
                f"Systolic is {'increasing' if slope > 0 else 'decreasing'} "
                f"at {abs(slope):.2f} mmHg/day over the last 30 days."
            ),
            details={"slope_mmhg_per_day": round(slope, 3)},
        )

    @staticmethod
    def _irregular_pulse(readings: list[dict]) -> dict:
        """More than 10 % of readings with abnormal pulse (< 50 or > 100)."""
        pulse_readings = [r for r in readings if r.get("pulse")]
        if not pulse_readings:
            return _risk(False, "low", 0, "No pulse readings available.", {})

        irregular = [r for r in pulse_readings if r["pulse"] > 100 or r["pulse"] < 50]
        pct = len(irregular) / len(pulse_readings) * 100
        detected = pct > 10

        return _risk(
            detected,
            severity="medium" if pct > 25 else ("low" if not detected else "low"),
            score=int(pct),
            description=(
                f"{pct:.0f}% of pulse readings are irregular (< 50 or > 100 bpm)."
            ),
            details={
                "irregular_count": len(irregular),
                "total_pulse_readings": len(pulse_readings),
                "percentage": round(pct, 1),
            },
        )

    @staticmethod
    def _reading_gaps(readings: list[dict]) -> dict:
        """Any gap > 7 days without a reading."""
        if len(readings) < 2:
            return _risk(False, "low", 0, "Only one reading available.", {})

        try:
            ts = sorted([datetime.fromisoformat(r["timestamp"]) for r in readings])
        except Exception:
            return _risk(False, "low", 0, "Cannot parse timestamps.", {})

        gaps = []
        for i in range(1, len(ts)):
            delta = (ts[i] - ts[i - 1]).days
            if delta > 7:
                gaps.append({"from": ts[i - 1].isoformat(), "to": ts[i].isoformat(), "days": delta})

        detected = len(gaps) > 0
        max_gap = max((g["days"] for g in gaps), default=0)

        return _risk(
            detected,
            severity="medium" if max_gap > 14 else ("low" if not detected else "low"),
            score=min(100, max_gap * 5) if detected else 0,
            description=(
                f"Found {len(gaps)} gap(s) of > 7 days without a reading. Longest gap: {max_gap} days."
                if detected else "No reading gaps > 7 days detected."
            ),
            details={"gaps": gaps, "max_gap_days": max_gap},
        )

    # ── Utilities ────────────────────────────────────────────────────────────

    @staticmethod
    def _last_n_days(readings: list[dict], days: int) -> list[dict]:
        if not readings:
            return []
        try:
            cutoff = datetime.fromisoformat(readings[-1]["timestamp"]) - timedelta(days=days)
            return [r for r in readings if datetime.fromisoformat(r["timestamp"]) >= cutoff]
        except Exception:
            return readings

    @staticmethod
    def _hour_bucket(r: dict) -> str:
        try:
            h = datetime.fromisoformat(r["timestamp"]).hour
        except Exception:
            return "unknown"
        if 6 <= h <= 11:
            return "morning"
        if 12 <= h <= 17:
            return "afternoon"
        if 18 <= h <= 22:
            return "evening"
        return "night"

    @staticmethod
    def _all_not_detected(reason: str) -> dict:
        keys = [
            "frequent_hypertension", "morning_hypertension", "nocturnal_hypertension",
            "sudden_spike", "increasing_trend", "irregular_pulse", "reading_gaps",
        ]
        return {k: _risk(False, "low", 0, reason, {}) for k in keys}


# ── Helper factory ────────────────────────────────────────────────────────────

def _risk(detected: bool, severity: str, score: int, description: str, details: dict) -> dict:
    return {
        "detected": detected,
        "severity": severity,
        "score": score,
        "description": description,
        "details": details,
    }
