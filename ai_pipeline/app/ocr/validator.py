"""
BPVision — BP Reading Validator
==================================
Validates and auto-corrects extracted blood pressure readings before
they are stored or analysed.

Validation rules (per clinical guidelines)
-------------------------------------------
• Systolic  : 60 – 300 mmHg
• Diastolic : 40 – 200 mmHg
• Pulse     : 30 – 250 bpm
• SYS > DIA (systolic must always exceed diastolic)
• Pulse pressure (SYS − DIA) : 20 – 100 mmHg

Auto-correction attempts
-------------------------
1. If SYS < DIA → try swapping the two values.
2. If a value is ~10× too large  (e.g. 1200) → divide by 10.
3. If a value is ~10× too small  (e.g. 12)   → multiply by 10.
"""

from __future__ import annotations

import logging
from typing import Optional

from app.config import (
    VALIDATION_DIA_MAX,
    VALIDATION_DIA_MIN,
    VALIDATION_PULSE_MAX,
    VALIDATION_PULSE_MIN,
    VALIDATION_PULSE_PRESSURE_MAX,
    VALIDATION_PULSE_PRESSURE_MIN,
    VALIDATION_SYS_MAX,
    VALIDATION_SYS_MIN,
)

logger = logging.getLogger("bpvision.ocr.validator")


class BPReadingValidator:
    """
    Validates extracted BP readings and attempts lightweight auto-correction.

    Usage
    -----
    >>> validator = BPReadingValidator()
    >>> result = validator.validate(systolic=125, diastolic=82, pulse=72)
    >>> result["is_valid"]
    True
    """

    # ── Public API ──────────────────────────────────────────────────────────

    def validate(
        self,
        systolic: Optional[int],
        diastolic: Optional[int],
        pulse: Optional[int],
    ) -> dict:
        """
        Validate (and optionally auto-correct) a BP reading.

        Parameters
        ----------
        systolic, diastolic, pulse : int or None
            Raw extracted values.  None means OCR could not detect that field.

        Returns
        -------
        dict:
            is_valid         – bool
            corrected_values – {systolic, diastolic, pulse} after corrections
            warnings         – list[str]  non-fatal issues
            rejection_reason – str or None  (set when is_valid is False)
            corrections_made – list[str]  human-readable corrections applied
        """
        warnings: list[str] = []
        corrections: list[str] = []
        rejection_reason: Optional[str] = None

        # Step 1 – check for missing values
        if systolic is None or diastolic is None:
            return self._reject(
                "One or more required fields (SYS/DIA) could not be extracted.",
                warnings,
                systolic,
                diastolic,
                pulse,
            )

        sys_v, dia_v, pul_v = systolic, diastolic, pulse

        # Step 2 – scale corrections
        sys_v, msg = self._scale_correct(sys_v, VALIDATION_SYS_MIN, VALIDATION_SYS_MAX, "systolic")
        if msg:
            corrections.append(msg)

        dia_v, msg = self._scale_correct(dia_v, VALIDATION_DIA_MIN, VALIDATION_DIA_MAX, "diastolic")
        if msg:
            corrections.append(msg)

        if pul_v is not None:
            pul_v, msg = self._scale_correct(pul_v, VALIDATION_PULSE_MIN, VALIDATION_PULSE_MAX, "pulse")
            if msg:
                corrections.append(msg)

        # Step 3 – range validation
        if not (VALIDATION_SYS_MIN <= sys_v <= VALIDATION_SYS_MAX):
            rejection_reason = (
                f"Systolic {sys_v} is outside valid range "
                f"[{VALIDATION_SYS_MIN}, {VALIDATION_SYS_MAX}]."
            )

        if not (VALIDATION_DIA_MIN <= dia_v <= VALIDATION_DIA_MAX):
            rejection_reason = rejection_reason or (
                f"Diastolic {dia_v} is outside valid range "
                f"[{VALIDATION_DIA_MIN}, {VALIDATION_DIA_MAX}]."
            )

        if pul_v is not None and not (VALIDATION_PULSE_MIN <= pul_v <= VALIDATION_PULSE_MAX):
            warnings.append(
                f"Pulse {pul_v} is outside expected range "
                f"[{VALIDATION_PULSE_MIN}, {VALIDATION_PULSE_MAX}]; "
                "treating as missing."
            )
            pul_v = None

        # Step 4 – SYS > DIA check; attempt swap
        if rejection_reason is None and sys_v <= dia_v:
            logger.debug("SYS(%d) ≤ DIA(%d); attempting swap.", sys_v, dia_v)
            if (
                VALIDATION_SYS_MIN <= dia_v <= VALIDATION_SYS_MAX
                and VALIDATION_DIA_MIN <= sys_v <= VALIDATION_DIA_MAX
                and dia_v > sys_v
            ):
                sys_v, dia_v = dia_v, sys_v
                corrections.append(
                    f"Swapped SYS and DIA values ({dia_v} / {sys_v}) because SYS was ≤ DIA."
                )
            else:
                rejection_reason = (
                    f"Systolic ({sys_v}) must be greater than diastolic ({dia_v})."
                )

        # Step 5 – Pulse pressure check
        if rejection_reason is None:
            pp = sys_v - dia_v
            if not (VALIDATION_PULSE_PRESSURE_MIN <= pp <= VALIDATION_PULSE_PRESSURE_MAX):
                warnings.append(
                    f"Pulse pressure {pp} mmHg is outside expected range "
                    f"[{VALIDATION_PULSE_PRESSURE_MIN}, {VALIDATION_PULSE_PRESSURE_MAX}]. "
                    "Reading may be inaccurate."
                )

        is_valid = rejection_reason is None

        return {
            "is_valid": is_valid,
            "corrected_values": {
                "systolic": sys_v,
                "diastolic": dia_v,
                "pulse": pul_v,
            },
            "warnings": warnings,
            "rejection_reason": rejection_reason,
            "corrections_made": corrections,
        }

    # ── Private Helpers ─────────────────────────────────────────────────────

    @staticmethod
    def _scale_correct(
        value: int, min_valid: int, max_valid: int, field_name: str
    ) -> tuple[int, str]:
        """
        Attempt to fix a value that is 10× too large or 10× too small.

        Returns (corrected_value, correction_message).
        """
        if value > max_valid and value // 10 >= min_valid:
            corrected = value // 10
            msg = f"Auto-corrected {field_name}: {value} → {corrected} (divided by 10)."
            logger.debug(msg)
            return corrected, msg

        if value < min_valid and value * 10 <= max_valid:
            corrected = value * 10
            msg = f"Auto-corrected {field_name}: {value} → {corrected} (multiplied by 10)."
            logger.debug(msg)
            return corrected, msg

        return value, ""

    @staticmethod
    def _reject(
        reason: str,
        warnings: list,
        sys_v: Optional[int],
        dia_v: Optional[int],
        pul_v: Optional[int],
    ) -> dict:
        """Build a rejection response."""
        return {
            "is_valid": False,
            "corrected_values": {
                "systolic": sys_v,
                "diastolic": dia_v,
                "pulse": pul_v,
            },
            "warnings": warnings,
            "rejection_reason": reason,
            "corrections_made": [],
        }
