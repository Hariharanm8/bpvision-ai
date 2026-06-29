"""
BPVision — BP Classifier
==========================
Classifies blood pressure readings according to the
ACC/AHA 2017 Hypertension Guidelines.

Categories
----------
- Hypotension          : SYS < 90  OR  DIA < 60
- Normal               : SYS < 120 AND DIA < 80
- Elevated             : SYS 120-129 AND DIA < 80
- Hypertension Stage 1 : SYS 130-139 OR  DIA 80-89
- Hypertension Stage 2 : SYS ≥ 140  OR  DIA ≥ 90
- Hypertensive Crisis  : SYS > 180  OR  DIA > 120

Additional derived metrics
--------------------------
- MAP (Mean Arterial Pressure) = DIA + (SYS - DIA) / 3
- Pulse Pressure               = SYS - DIA
"""

from __future__ import annotations

import logging

from app.config import (
    BP_CRISIS_DIA_MIN,
    BP_CRISIS_SYS_MIN,
    BP_ELEVATED_SYS_MAX,
    BP_HYPOTENSION_DIA_MAX,
    BP_HYPOTENSION_SYS_MAX,
    BP_NORMAL_DIA_MAX,
    BP_NORMAL_SYS_MAX,
    BP_STAGE1_DIA_MAX,
    BP_STAGE1_SYS_MAX,
)

logger = logging.getLogger("bpvision.analytics.classifier")

# ── Category constants ───────────────────────────────────────────────────────
CATEGORY_HYPOTENSION = "Hypotension"
CATEGORY_NORMAL = "Normal"
CATEGORY_ELEVATED = "Elevated"
CATEGORY_STAGE1 = "Hypertension Stage 1"
CATEGORY_STAGE2 = "Hypertension Stage 2"
CATEGORY_CRISIS = "Hypertensive Crisis"

# Colour codes for UI (CSS-style)
CATEGORY_COLORS: dict[str, str] = {
    CATEGORY_HYPOTENSION: "#3B82F6",   # blue
    CATEGORY_NORMAL: "#22C55E",        # green
    CATEGORY_ELEVATED: "#EAB308",      # yellow
    CATEGORY_STAGE1: "#F97316",        # orange
    CATEGORY_STAGE2: "#EF4444",        # red
    CATEGORY_CRISIS: "#7F1D1D",        # dark-red
}

# Urgency levels
CATEGORY_URGENCY: dict[str, str] = {
    CATEGORY_HYPOTENSION: "moderate",
    CATEGORY_NORMAL: "none",
    CATEGORY_ELEVATED: "low",
    CATEGORY_STAGE1: "moderate",
    CATEGORY_STAGE2: "high",
    CATEGORY_CRISIS: "emergency",
}


class BPClassifier:
    """
    Classifies a single BP reading using ACC/AHA 2017 guidelines.

    Usage
    -----
    >>> clf = BPClassifier()
    >>> result = clf.classify(systolic=135, diastolic=88, pulse=72)
    >>> result["category"]
    'Hypertension Stage 1'
    """

    def classify(self, systolic: int, diastolic: int, pulse: int = None) -> dict:
        """
        Classify a blood pressure reading.

        Parameters
        ----------
        systolic : int   — systolic BP (mmHg)
        diastolic : int  — diastolic BP (mmHg)
        pulse : int      — heart rate (bpm), optional

        Returns
        -------
        dict:
            category        – str  classification category
            color           – str  CSS colour code for UI
            urgency         – str  none / low / moderate / high / emergency
            map             – float  mean arterial pressure
            pulse_pressure  – int    pulse pressure
            pulse_category  – str    normal / bradycardia / tachycardia / None
            description     – str    human-readable explanation
            seek_care       – bool   whether immediate medical attention is advised
            guidelines      – str    "ACC/AHA 2017"
        """
        if systolic is None or diastolic is None:
            raise ValueError("Systolic and diastolic must be provided.")

        category = self._classify_category(systolic, diastolic)
        map_val = round(diastolic + (systolic - diastolic) / 3, 1)
        pulse_pressure = systolic - diastolic
        pulse_cat = self._classify_pulse(pulse) if pulse is not None else None
        description = self._describe(category, systolic, diastolic)
        seek_care = category in (CATEGORY_CRISIS, CATEGORY_STAGE2)

        logger.debug(
            "Classified %d/%d as '%s' (MAP=%.1f, PP=%d)",
            systolic, diastolic, category, map_val, pulse_pressure,
        )

        return {
            "category": category,
            "color": CATEGORY_COLORS[category],
            "urgency": CATEGORY_URGENCY[category],
            "map": map_val,
            "pulse_pressure": pulse_pressure,
            "pulse_category": pulse_cat,
            "description": description,
            "seek_care": seek_care,
            "guidelines": "ACC/AHA 2017",
        }

    def classify_multiple(self, readings: list[dict]) -> list[dict]:
        """
        Classify a list of readings.

        Each element should have keys: systolic, diastolic, [pulse].
        Returns the same list with a 'classification' key appended to each.
        """
        results = []
        for r in readings:
            try:
                cls = self.classify(
                    systolic=r["systolic"],
                    diastolic=r["diastolic"],
                    pulse=r.get("pulse"),
                )
                results.append({**r, "classification": cls})
            except Exception as exc:
                logger.warning("Could not classify reading %s: %s", r, exc)
                results.append({**r, "classification": None})
        return results

    def category_distribution(self, readings: list[dict]) -> dict:
        """
        Count readings per category.

        Returns dict of {category: count, percentage: float}.
        """
        from collections import Counter

        classified = self.classify_multiple(readings)
        counts: Counter = Counter()
        for r in classified:
            if r.get("classification"):
                counts[r["classification"]["category"]] += 1

        total = sum(counts.values()) or 1
        return {
            cat: {"count": cnt, "percentage": round(cnt / total * 100, 1)}
            for cat, cnt in counts.items()
        }

    # ── Private ─────────────────────────────────────────────────────────────

    @staticmethod
    def _classify_category(sys: int, dia: int) -> str:
        """Core classification logic per ACC/AHA 2017."""
        if sys > BP_CRISIS_SYS_MIN or dia > BP_CRISIS_DIA_MIN:
            return CATEGORY_CRISIS
        if sys < BP_HYPOTENSION_SYS_MAX or dia < BP_HYPOTENSION_DIA_MAX:
            return CATEGORY_HYPOTENSION
        if sys >= 140 or dia >= 90:
            return CATEGORY_STAGE2
        if sys >= 130 or dia >= 80:
            return CATEGORY_STAGE1
        if BP_NORMAL_SYS_MAX <= sys <= BP_ELEVATED_SYS_MAX and dia < BP_NORMAL_DIA_MAX:
            return CATEGORY_ELEVATED
        if sys < BP_NORMAL_SYS_MAX and dia < BP_NORMAL_DIA_MAX:
            return CATEGORY_NORMAL
        # Catch-all (edge cases)
        return CATEGORY_ELEVATED

    @staticmethod
    def _classify_pulse(pulse: int) -> str:
        if pulse < 50:
            return "bradycardia"
        if pulse > 100:
            return "tachycardia"
        return "normal"

    @staticmethod
    def _describe(category: str, sys: int, dia: int) -> str:
        descriptions = {
            CATEGORY_HYPOTENSION: (
                f"Your reading of {sys}/{dia} mmHg is below normal (low blood pressure). "
                "This may cause dizziness or fainting. Consult your doctor if symptomatic."
            ),
            CATEGORY_NORMAL: (
                f"Your reading of {sys}/{dia} mmHg is within the normal range. "
                "Keep up your healthy lifestyle habits!"
            ),
            CATEGORY_ELEVATED: (
                f"Your reading of {sys}/{dia} mmHg is elevated. "
                "Lifestyle changes (diet, exercise, reduced sodium) are recommended."
            ),
            CATEGORY_STAGE1: (
                f"Your reading of {sys}/{dia} mmHg indicates Hypertension Stage 1. "
                "Consult your doctor about lifestyle changes and possible treatment."
            ),
            CATEGORY_STAGE2: (
                f"Your reading of {sys}/{dia} mmHg indicates Hypertension Stage 2. "
                "Medical treatment is likely needed. Please consult your doctor promptly."
            ),
            CATEGORY_CRISIS: (
                f"Your reading of {sys}/{dia} mmHg represents a Hypertensive Crisis. "
                "SEEK EMERGENCY MEDICAL CARE IMMEDIATELY."
            ),
        }
        return descriptions.get(category, f"Reading: {sys}/{dia} mmHg — Category: {category}.")
