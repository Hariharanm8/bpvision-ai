"""
BPVision — Statistical Trend Analyzer
========================================
Provides comprehensive statistical analysis of historical BP readings.

Analyses produced
------------------
- linear_trend          : slope (mmHg/day) for SYS and DIA
- moving_averages       : rolling means over 7 / 14 / 30 / 90 days
- variability           : std dev and coefficient of variation
- morning_hypertension  : flag if morning readings > evening by ≥ 10 mmHg
- white_coat_detection  : flag if clinic readings consistently higher than home
- time_of_day_pattern   : {morning, afternoon, evening, night} averages
- day_of_week_pattern   : per-weekday averages
- anomalies             : readings > 2 σ from mean
"""

from __future__ import annotations

import logging
import math
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Optional

import numpy as np

logger = logging.getLogger("bpvision.analytics.trend_analyzer")

# Time-of-day buckets
_TOD_BUCKETS: dict[str, tuple[int, int]] = {
    "morning":   (6, 11),
    "afternoon": (12, 17),
    "evening":   (18, 22),
    "night":     (23, 5),   # wraps midnight
}


class TrendAnalyzer:
    """
    Computes comprehensive statistical trend analysis over a list of readings.

    Each reading dict must have at minimum:
        systolic  : int
        diastolic : int
        timestamp : str  (ISO-8601 datetime, e.g. "2024-01-15T08:30:00")

    Optional fields used if present:
        pulse     : int
        context   : str   ("home" | "clinic" | "hospital")
    """

    def analyze(self, readings: list[dict]) -> dict:
        """
        Run the full trend analysis suite.

        Parameters
        ----------
        readings : list[dict]
            Chronologically-ordered list of BP readings.

        Returns
        -------
        dict  (see module docstring for full key list)
        """
        if not readings:
            return self._empty_result()

        sorted_readings = self._sort_readings(readings)
        sys_vals = [r["systolic"] for r in sorted_readings]
        dia_vals = [r["diastolic"] for r in sorted_readings]
        timestamps = [self._parse_ts(r["timestamp"]) for r in sorted_readings]

        result: dict = {
            "total_readings": len(sorted_readings),
            "date_range": {
                "start": timestamps[0].isoformat() if timestamps else None,
                "end": timestamps[-1].isoformat() if timestamps else None,
            },
            "linear_trend": self._linear_trend(sys_vals, dia_vals, timestamps),
            "moving_averages": self._moving_averages(sorted_readings),
            "summary_stats": self._summary_stats(sys_vals, dia_vals),
            "variability": self._variability(sys_vals, dia_vals),
            "time_of_day_pattern": self._time_of_day(sorted_readings),
            "day_of_week_pattern": self._day_of_week(sorted_readings, timestamps),
            "morning_hypertension": self._detect_morning_hypertension(sorted_readings),
            "white_coat_detection": self._detect_white_coat(sorted_readings),
            "anomalies": self._detect_anomalies(sorted_readings, sys_vals, dia_vals),
            "reading_gaps": self._find_gaps(timestamps),
        }

        return result

    # ── Core Analyses ───────────────────────────────────────────────────────

    @staticmethod
    def _linear_trend(sys_vals, dia_vals, timestamps) -> dict:
        """Compute linear regression slope (mmHg per day)."""
        if len(timestamps) < 2:
            return {"systolic_slope": 0.0, "diastolic_slope": 0.0, "direction": "stable"}

        # Convert timestamps to days from first reading
        t0 = timestamps[0]
        days = np.array([(t - t0).total_seconds() / 86400 for t in timestamps])

        def slope(vals):
            x = days - days.mean()
            y = np.array(vals, dtype=float) - np.mean(vals)
            return float(np.dot(x, y) / (np.dot(x, x) + 1e-9))

        sys_slope = slope(sys_vals)
        dia_slope = slope(dia_vals)

        if sys_slope > 0.3:
            direction = "increasing"
        elif sys_slope < -0.3:
            direction = "decreasing"
        else:
            direction = "stable"

        return {
            "systolic_slope": round(sys_slope, 3),
            "diastolic_slope": round(dia_slope, 3),
            "direction": direction,
            "interpretation": (
                f"Systolic is {'rising' if sys_slope > 0 else 'falling'} by "
                f"{abs(sys_slope):.2f} mmHg/day on average."
            ),
        }

    @staticmethod
    def _moving_averages(readings: list[dict]) -> dict:
        """Compute rolling means for 7 / 14 / 30 / 90 days."""
        results = {}
        windows = [7, 14, 30, 90]

        for w in windows:
            subset = readings[-w:] if len(readings) >= w else readings
            if subset:
                avg_sys = round(sum(r["systolic"] for r in subset) / len(subset), 1)
                avg_dia = round(sum(r["diastolic"] for r in subset) / len(subset), 1)
                avg_pul = None
                pulse_vals = [r["pulse"] for r in subset if r.get("pulse")]
                if pulse_vals:
                    avg_pul = round(sum(pulse_vals) / len(pulse_vals), 1)
                results[f"{w}d"] = {
                    "systolic": avg_sys,
                    "diastolic": avg_dia,
                    "pulse": avg_pul,
                    "readings_count": len(subset),
                }
            else:
                results[f"{w}d"] = None

        return results

    @staticmethod
    def _summary_stats(sys_vals: list, dia_vals: list) -> dict:
        sys_arr = np.array(sys_vals, dtype=float)
        dia_arr = np.array(dia_vals, dtype=float)
        return {
            "systolic": {
                "mean": round(float(np.mean(sys_arr)), 1),
                "median": round(float(np.median(sys_arr)), 1),
                "min": int(np.min(sys_arr)),
                "max": int(np.max(sys_arr)),
                "std": round(float(np.std(sys_arr)), 1),
            },
            "diastolic": {
                "mean": round(float(np.mean(dia_arr)), 1),
                "median": round(float(np.median(dia_arr)), 1),
                "min": int(np.min(dia_arr)),
                "max": int(np.max(dia_arr)),
                "std": round(float(np.std(dia_arr)), 1),
            },
        }

    @staticmethod
    def _variability(sys_vals: list, dia_vals: list) -> dict:
        sys_arr = np.array(sys_vals, dtype=float)
        dia_arr = np.array(dia_vals, dtype=float)

        def cv(arr):
            mean = np.mean(arr)
            return round(float(np.std(arr) / mean * 100), 1) if mean else 0.0

        sys_cv = cv(sys_arr)

        if sys_cv < 5:
            label = "very stable"
        elif sys_cv < 10:
            label = "moderately variable"
        else:
            label = "quite variable"

        return {
            "systolic_std": round(float(np.std(sys_arr)), 1),
            "diastolic_std": round(float(np.std(dia_arr)), 1),
            "systolic_cv": sys_cv,
            "diastolic_cv": cv(dia_arr),
            "label": label,
        }

    def _time_of_day(self, readings: list[dict]) -> dict:
        """Average readings by time-of-day bucket."""
        buckets: dict[str, list] = defaultdict(list)
        for r in readings:
            ts = self._parse_ts(r["timestamp"])
            bucket = self._tod_bucket(ts.hour)
            buckets[bucket].append(r)

        result = {}
        for bucket, rs in buckets.items():
            if rs:
                result[bucket] = {
                    "systolic_avg": round(sum(r["systolic"] for r in rs) / len(rs), 1),
                    "diastolic_avg": round(sum(r["diastolic"] for r in rs) / len(rs), 1),
                    "count": len(rs),
                }
        return result

    def _day_of_week(self, readings: list[dict], timestamps: list[datetime]) -> dict:
        """Average readings per weekday."""
        day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        buckets: dict[int, list] = defaultdict(list)
        for r, ts in zip(readings, timestamps):
            buckets[ts.weekday()].append(r)

        return {
            day_names[dow]: {
                "systolic_avg": round(sum(r["systolic"] for r in rs) / len(rs), 1),
                "diastolic_avg": round(sum(r["diastolic"] for r in rs) / len(rs), 1),
                "count": len(rs),
            }
            for dow, rs in buckets.items()
            if rs
        }

    def _detect_morning_hypertension(self, readings: list[dict]) -> dict:
        """
        Flag morning hypertension: morning SYS ≥ 10 mmHg above evening SYS consistently.
        """
        morning = [r for r in readings if self._tod_bucket(self._parse_ts(r["timestamp"]).hour) == "morning"]
        evening = [r for r in readings if self._tod_bucket(self._parse_ts(r["timestamp"]).hour) == "evening"]

        if len(morning) < 3 or len(evening) < 3:
            return {"detected": False, "reason": "Insufficient morning or evening readings."}

        avg_morning_sys = sum(r["systolic"] for r in morning) / len(morning)
        avg_evening_sys = sum(r["systolic"] for r in evening) / len(evening)
        diff = avg_morning_sys - avg_evening_sys

        return {
            "detected": diff >= 10,
            "morning_avg_sys": round(avg_morning_sys, 1),
            "evening_avg_sys": round(avg_evening_sys, 1),
            "difference": round(diff, 1),
            "description": (
                "Morning hypertension pattern detected." if diff >= 10
                else "No significant morning hypertension pattern."
            ),
        }

    @staticmethod
    def _detect_white_coat(readings: list[dict]) -> dict:
        """
        Detect white-coat hypertension: clinic readings consistently higher than home.
        """
        clinic = [r for r in readings if r.get("context") == "clinic"]
        home = [r for r in readings if r.get("context") == "home"]

        if len(clinic) < 2 or len(home) < 2:
            return {"detected": False, "reason": "Insufficient clinic or home readings."}

        avg_clinic = sum(r["systolic"] for r in clinic) / len(clinic)
        avg_home = sum(r["systolic"] for r in home) / len(home)
        diff = avg_clinic - avg_home

        return {
            "detected": diff >= 10,
            "clinic_avg_sys": round(avg_clinic, 1),
            "home_avg_sys": round(avg_home, 1),
            "difference": round(diff, 1),
            "description": (
                "White-coat hypertension pattern detected (clinic significantly higher than home)."
                if diff >= 10
                else "No white-coat pattern detected."
            ),
        }

    @staticmethod
    def _detect_anomalies(readings: list[dict], sys_vals: list, dia_vals: list) -> list[dict]:
        """Return readings more than 2 std deviations from the mean."""
        if len(sys_vals) < 3:
            return []

        sys_mean = float(np.mean(sys_vals))
        sys_std = float(np.std(sys_vals))
        dia_mean = float(np.mean(dia_vals))
        dia_std = float(np.std(dia_vals))

        anomalies = []
        for r, sv, dv in zip(readings, sys_vals, dia_vals):
            reasons = []
            if sys_std > 0 and abs(sv - sys_mean) > 2 * sys_std:
                reasons.append(f"SYS {sv} is {abs(sv - sys_mean):.1f} mmHg from mean ({sys_mean:.1f})")
            if dia_std > 0 and abs(dv - dia_mean) > 2 * dia_std:
                reasons.append(f"DIA {dv} is {abs(dv - dia_mean):.1f} mmHg from mean ({dia_mean:.1f})")
            if reasons:
                anomalies.append({
                    "timestamp": r.get("timestamp"),
                    "systolic": sv,
                    "diastolic": dv,
                    "reasons": reasons,
                })

        return anomalies

    @staticmethod
    def _find_gaps(timestamps: list[datetime]) -> list[dict]:
        """Find gaps larger than 7 days between consecutive readings."""
        gaps = []
        for i in range(1, len(timestamps)):
            delta = timestamps[i] - timestamps[i - 1]
            if delta.days > 7:
                gaps.append({
                    "from": timestamps[i - 1].isoformat(),
                    "to": timestamps[i].isoformat(),
                    "days": delta.days,
                })
        return gaps

    # ── Utilities ────────────────────────────────────────────────────────────

    @staticmethod
    def _sort_readings(readings: list[dict]) -> list[dict]:
        def _key(r):
            try:
                return datetime.fromisoformat(r.get("timestamp", "2000-01-01T00:00:00"))
            except Exception:
                return datetime(2000, 1, 1)
        return sorted(readings, key=_key)

    @staticmethod
    def _parse_ts(ts_str: str) -> datetime:
        try:
            return datetime.fromisoformat(ts_str)
        except Exception:
            return datetime(2000, 1, 1)

    @staticmethod
    def _tod_bucket(hour: int) -> str:
        if 6 <= hour <= 11:
            return "morning"
        if 12 <= hour <= 17:
            return "afternoon"
        if 18 <= hour <= 22:
            return "evening"
        return "night"

    @staticmethod
    def _empty_result() -> dict:
        return {
            "total_readings": 0,
            "date_range": {"start": None, "end": None},
            "linear_trend": None,
            "moving_averages": {},
            "summary_stats": None,
            "variability": None,
            "time_of_day_pattern": {},
            "day_of_week_pattern": {},
            "morning_hypertension": {"detected": False},
            "white_coat_detection": {"detected": False},
            "anomalies": [],
            "reading_gaps": [],
        }
