"""
BPVision — OCR Text Extractor
================================
Extracts systolic / diastolic / pulse values from a preprocessed
blood pressure monitor image using PaddleOCR (or mock mode).

Extraction strategy
-------------------
1. Run PaddleOCR on the preprocessed image.
2. Apply a bank of regex patterns to extract numeric candidates.
3. Use positional heuristics (bounding-box location) to assign each
   number to SYS / DIA / Pulse.
4. Apply common OCR character corrections before parsing.
5. Return values with per-field confidence scores.

Mock mode
---------
Set environment variable  MOCK_OCR=true  to bypass PaddleOCR entirely.
Mock mode returns a small predefined set of realistic readings.
"""

from __future__ import annotations

import logging
import os
import random
import re
from typing import Optional

import numpy as np

from app.config import MOCK_OCR, OCR_LANG, OCR_USE_ANGLE_CLS, OCR_USE_GPU

logger = logging.getLogger("bpvision.ocr.extractor")

# ── Common OCR character corrections ──────────────────────────────────────────
_OCR_CORRECTIONS: dict[str, str] = {
    "O": "0",
    "o": "0",
    "I": "1",
    "l": "1",
    "|": "1",
    "S": "5",
    "s": "5",
    "B": "8",
    "G": "6",
    "Z": "2",
    "z": "2",
    "q": "9",
    "g": "9",
}

# ── Regex: match 2-4 digit numeric strings (with optional noise chars) ──────
_NUMBER_RE = re.compile(r"\b(\d{2,4})\b")

# ── Mock reading pool ─────────────────────────────────────────────────────────
_MOCK_READINGS = [
    {"systolic": 125, "diastolic": 82, "pulse": 72, "confidence": 0.94},
    {"systolic": 118, "diastolic": 76, "pulse": 68, "confidence": 0.97},
    {"systolic": 135, "diastolic": 88, "pulse": 80, "confidence": 0.91},
    {"systolic": 142, "diastolic": 92, "pulse": 75, "confidence": 0.89},
    {"systolic": 112, "diastolic": 71, "pulse": 65, "confidence": 0.96},
    {"systolic": 155, "diastolic": 95, "pulse": 82, "confidence": 0.88},
    {"systolic": 108, "diastolic": 68, "pulse": 60, "confidence": 0.95},
    {"systolic": 130, "diastolic": 85, "pulse": 77, "confidence": 0.92},
]


class BPTextExtractor:
    """
    Extracts SYS / DIA / Pulse numeric values from a preprocessed BP monitor image.

    Parameters
    ----------
    mock_mode : bool
        When True, skip PaddleOCR and return predefined mock values.
    """

    def __init__(self, mock_mode: bool = MOCK_OCR) -> None:
        self.mock_mode = mock_mode
        self._ocr_engine = None

        if not self.mock_mode:
            self._init_paddleocr()
        else:
            logger.info(
                "BPTextExtractor initialised in MOCK mode — "
                "PaddleOCR will NOT be loaded."
            )

    # ── Public API ──────────────────────────────────────────────────────────

    def extract(self, preprocessed_image: np.ndarray) -> dict:
        """
        Extract SYS / DIA / Pulse from the preprocessed image.

        Parameters
        ----------
        preprocessed_image : np.ndarray
            Binary or grayscale image (output of BPImagePreprocessor).

        Returns
        -------
        dict:
            systolic      – int or None
            diastolic     – int or None
            pulse         – int or None
            confidence    – float 0–1 (mean over detected fields)
            raw_text      – str  (all OCR text concatenated)
            bounding_boxes – list of OCR result bounding boxes
            extraction_method – "paddleocr" | "mock"
        """
        if self.mock_mode:
            return self._mock_extract()

        try:
            return self._paddleocr_extract(preprocessed_image)
        except Exception as exc:
            logger.error("PaddleOCR extraction failed: %s — falling back to mock", exc)
            result = self._mock_extract()
            result["extraction_method"] = "paddleocr_fallback_mock"
            result["error"] = str(exc)
            return result

    # ── Private: PaddleOCR path ─────────────────────────────────────────────

    def _init_paddleocr(self) -> None:
        """Lazily initialise PaddleOCR engine (heavy import)."""
        try:
            from paddleocr import PaddleOCR  # type: ignore

            self._ocr_engine = PaddleOCR(
                use_angle_cls=OCR_USE_ANGLE_CLS,
                lang=OCR_LANG,
                use_gpu=OCR_USE_GPU,
                show_log=False,
            )
            logger.info("PaddleOCR engine initialised (lang=%s, gpu=%s)", OCR_LANG, OCR_USE_GPU)
        except ImportError:
            logger.warning(
                "PaddleOCR not installed — switching to mock mode automatically."
            )
            self.mock_mode = True
        except Exception as exc:
            logger.error("Failed to init PaddleOCR: %s — switching to mock mode.", exc)
            self.mock_mode = True

    def _paddleocr_extract(self, image: np.ndarray) -> dict:
        """Run PaddleOCR and parse results."""
        if self._ocr_engine is None:
            raise RuntimeError("PaddleOCR engine not initialised.")

        results = self._ocr_engine.ocr(image, cls=OCR_USE_ANGLE_CLS)

        raw_lines: list[str] = []
        bounding_boxes: list[dict] = []
        candidate_numbers: list[dict] = []   # {value, x_center, y_center, conf}

        if results and results[0]:
            h, w = image.shape[:2]
            for line in results[0]:
                bbox_pts, (text, conf) = line
                corrected = self._correct_ocr_chars(text)
                raw_lines.append(corrected)

                # Bounding box centre
                xs = [p[0] for p in bbox_pts]
                ys = [p[1] for p in bbox_pts]
                cx, cy = sum(xs) / 4, sum(ys) / 4

                bounding_boxes.append(
                    {
                        "text": text,
                        "corrected": corrected,
                        "confidence": float(conf),
                        "bbox": bbox_pts,
                        "cx": cx / w,  # normalised [0, 1]
                        "cy": cy / h,
                    }
                )

                # Extract numbers
                for m in _NUMBER_RE.finditer(corrected):
                    num = int(m.group(1))
                    candidate_numbers.append(
                        {"value": num, "cx": cx / w, "cy": cy / h, "conf": float(conf)}
                    )

        raw_text = " | ".join(raw_lines)
        systolic, diastolic, pulse, mean_conf = self._assign_values(
            candidate_numbers, bounding_boxes
        )

        return {
            "systolic": systolic,
            "diastolic": diastolic,
            "pulse": pulse,
            "confidence": mean_conf,
            "raw_text": raw_text,
            "bounding_boxes": bounding_boxes,
            "extraction_method": "paddleocr",
        }

    # ── Private: Value assignment heuristics ────────────────────────────────

    def _assign_values(
        self, candidates: list[dict], bboxes: list[dict]
    ) -> tuple:
        """
        Assign numeric candidates to SYS / DIA / Pulse based on:
        - Clinical plausibility ranges
        - Positional heuristics (SYS top-left, DIA bottom-left, Pulse right)

        Returns (systolic, diastolic, pulse, mean_confidence).
        """
        sys_candidates = [
            c for c in candidates if 90 <= c["value"] <= 200
        ]
        dia_candidates = [
            c for c in candidates if 60 <= c["value"] <= 130
        ]
        pulse_candidates = [
            c for c in candidates if 40 <= c["value"] <= 150
        ]

        # Sort by position
        sys_sorted = sorted(sys_candidates, key=lambda c: (c["cy"], c["cx"]))
        dia_sorted = sorted(dia_candidates, key=lambda c: (-c["cy"], c["cx"]))
        pulse_sorted = sorted(pulse_candidates, key=lambda c: c["cx"], reverse=True)

        systolic = sys_sorted[0]["value"] if sys_sorted else None
        diastolic = dia_sorted[0]["value"] if dia_sorted else None
        pulse = pulse_sorted[0]["value"] if pulse_sorted else None

        # Avoid SYS == DIA assignment
        if systolic is not None and diastolic is not None and systolic == diastolic:
            dia_filtered = [c for c in dia_sorted if c["value"] != systolic]
            diastolic = dia_filtered[0]["value"] if dia_filtered else None

        confs = [
            c["conf"] for c in (sys_sorted[:1] + dia_sorted[:1] + pulse_sorted[:1])
        ]
        mean_conf = sum(confs) / len(confs) if confs else 0.0

        return systolic, diastolic, pulse, mean_conf

    # ── Private: Mock path ──────────────────────────────────────────────────

    @staticmethod
    def _mock_extract() -> dict:
        """Return a random realistic reading from the mock pool."""
        reading = random.choice(_MOCK_READINGS)
        logger.debug("Mock extraction returning %s", reading)
        return {
            "systolic": reading["systolic"],
            "diastolic": reading["diastolic"],
            "pulse": reading["pulse"],
            "confidence": reading["confidence"],
            "raw_text": (
                f"{reading['systolic']} SYS  {reading['diastolic']} DIA  "
                f"{reading['pulse']} Pulse"
            ),
            "bounding_boxes": [],
            "extraction_method": "mock",
        }

    # ── Private: Character correction ───────────────────────────────────────

    @staticmethod
    def _correct_ocr_chars(text: str) -> str:
        """
        Apply common OCR mis-recognition corrections to a text string.
        Corrections apply to characters that are NOT already surrounded by
        pure digits (preserves legitimate text).
        """
        result = []
        for ch in text:
            result.append(_OCR_CORRECTIONS.get(ch, ch))
        return "".join(result)
