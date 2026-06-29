"""
BPVision — OCR Pipeline Orchestrator
=======================================
Ties together preprocessing → detection → extraction → validation into
a single high-level interface.

Usage
-----
    pipeline = BPOCRPipeline()

    # From a file path
    result = pipeline.process_image_file("photo.jpg")

    # From raw bytes (e.g. uploaded via FastAPI)
    result = pipeline.process_image_bytes(image_bytes)

    # From a NumPy array
    result = pipeline.process_image_array(np_array)
"""

from __future__ import annotations

import logging
import time
from pathlib import Path
from typing import Optional, Union

import cv2
import numpy as np

from .preprocessor import BPImagePreprocessor
from .detector import BPDisplayDetector
from .extractor import BPTextExtractor
from .validator import BPReadingValidator

logger = logging.getLogger("bpvision.ocr.pipeline")


class BPOCRPipeline:
    """
    End-to-end OCR pipeline for blood pressure monitor images.

    Parameters
    ----------
    mock_mode : bool or None
        If None, reads from MOCK_OCR environment variable.
        If True, runs without PaddleOCR (fast; for testing / development).
    """

    def __init__(self, mock_mode: Optional[bool] = None) -> None:
        from app.config import MOCK_OCR

        effective_mock = MOCK_OCR if mock_mode is None else mock_mode

        self.preprocessor = BPImagePreprocessor()
        self.detector = BPDisplayDetector()
        self.extractor = BPTextExtractor(mock_mode=effective_mock)
        self.validator = BPReadingValidator()
        self.mock_mode = effective_mock

        logger.info(
            "BPOCRPipeline ready (mock=%s).",
            self.mock_mode,
        )

    # ── Public API ──────────────────────────────────────────────────────────

    def process_image_file(self, file_path: Union[str, Path]) -> dict:
        """Load image from disk and run the full pipeline."""
        image = cv2.imread(str(file_path))
        if image is None:
            raise FileNotFoundError(f"Could not read image file: {file_path}")
        return self.process_image_array(image)

    def process_image_bytes(self, image_bytes: bytes) -> dict:
        """
        Decode raw image bytes (JPEG/PNG/etc.) and run the full pipeline.
        Suitable for handling HTTP multipart uploads.
        """
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        image = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if image is None:
            raise ValueError("Could not decode image bytes — unsupported format.")
        return self.process_image_array(image)

    def process_image_array(self, image: np.ndarray) -> dict:
        """
        Run the full pipeline on a NumPy BGR image array.

        Returns
        -------
        dict:
            ocr_result      – raw extraction output
            validation      – validation / correction output
            detection       – display region detection info
            preprocessing   – preprocessing metadata
            reading         – final clean {systolic, diastolic, pulse} or None
            is_valid        – bool
            processing_time_ms – int
        """
        t_start = time.perf_counter()

        # 1. Preprocess
        try:
            prep = self.preprocessor.preprocess(image)
        except Exception as exc:
            logger.error("Preprocessing failed: %s", exc)
            return self._error_response(f"Preprocessing failed: {exc}")

        # 2. Detect display region
        try:
            detection = self.detector.detect_display_region(prep["preprocessed"])
        except Exception as exc:
            logger.warning("Display detection failed: %s — using full image.", exc)
            detection = {
                "bounding_box": None,
                "confidence": 0.0,
                "method": "detection_error_fallback",
                "display_roi": prep["preprocessed"],
                "sub_regions": {},
            }

        # 3. Extract text
        try:
            ocr_result = self.extractor.extract(detection["display_roi"])
        except Exception as exc:
            logger.error("OCR extraction failed: %s", exc)
            return self._error_response(f"OCR extraction failed: {exc}")

        # 4. Validate & correct
        try:
            validation = self.validator.validate(
                systolic=ocr_result.get("systolic"),
                diastolic=ocr_result.get("diastolic"),
                pulse=ocr_result.get("pulse"),
            )
        except Exception as exc:
            logger.error("Validation failed: %s", exc)
            validation = {
                "is_valid": False,
                "corrected_values": {},
                "warnings": [],
                "rejection_reason": str(exc),
                "corrections_made": [],
            }

        elapsed_ms = int((time.perf_counter() - t_start) * 1000)

        final_reading = None
        if validation["is_valid"]:
            final_reading = validation["corrected_values"]

        return {
            "ocr_result": {
                "systolic": ocr_result.get("systolic"),
                "diastolic": ocr_result.get("diastolic"),
                "pulse": ocr_result.get("pulse"),
                "confidence": ocr_result.get("confidence"),
                "raw_text": ocr_result.get("raw_text"),
                "extraction_method": ocr_result.get("extraction_method"),
            },
            "validation": validation,
            "detection": {
                "bounding_box": detection.get("bounding_box"),
                "confidence": detection.get("confidence"),
                "method": detection.get("method"),
            },
            "preprocessing": prep.get("metadata", {}),
            "reading": final_reading,
            "is_valid": validation["is_valid"],
            "processing_time_ms": elapsed_ms,
        }

    # ── Private ─────────────────────────────────────────────────────────────

    @staticmethod
    def _error_response(message: str) -> dict:
        return {
            "ocr_result": {},
            "validation": {
                "is_valid": False,
                "rejection_reason": message,
                "warnings": [],
                "corrections_made": [],
                "corrected_values": {},
            },
            "detection": {},
            "preprocessing": {},
            "reading": None,
            "is_valid": False,
            "processing_time_ms": 0,
            "error": message,
        }
