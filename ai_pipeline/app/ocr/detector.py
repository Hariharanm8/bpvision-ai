"""
BPVision — Display Region Detector
====================================
Locates the LCD/LED display panel on a blood pressure monitor image and
optionally segments it into the three numeric regions (SYS / DIA / Pulse).

Detection strategy
------------------
1. Find all external contours on the preprocessed (binary) image.
2. Filter by:
   • area  ≥ 8 % of total image area
   • aspect ratio 1.2 – 4.0  (wider-than-tall rectangular display)
   • solidity ≥ 0.6          (solid, not a complex shape)
3. Return the best-scoring bounding box plus a confidence score.
4. Fall back to the full image ROI if nothing passes the filter.

Digit-region segmentation
--------------------------
Splits the detected display bounding box into three sub-regions:
    • systolic  — top-left  third
    • diastolic — bottom-left third
    • pulse     — right half
"""

from __future__ import annotations

import logging
from typing import Optional

import cv2
import numpy as np

logger = logging.getLogger("bpvision.ocr.detector")


class BPDisplayDetector:
    """
    Detects the rectangular display panel on a BP monitor image.

    Parameters
    ----------
    min_area_ratio : float
        Minimum fraction of total image area the display must occupy.
    aspect_ratio_range : tuple[float, float]
        (min, max) acceptable width-to-height ratio for the display.
    min_solidity : float
        Minimum solidity (area / convex-hull area) for the contour.
    """

    def __init__(
        self,
        min_area_ratio: float = 0.08,
        aspect_ratio_range: tuple = (1.1, 5.0),
        min_solidity: float = 0.55,
    ) -> None:
        self.min_area_ratio = min_area_ratio
        self.aspect_ratio_range = aspect_ratio_range
        self.min_solidity = min_solidity

    # ── Public API ──────────────────────────────────────────────────────────

    def detect_display_region(self, image: np.ndarray) -> dict:
        """
        Detect the display region bounding box.

        Parameters
        ----------
        image : np.ndarray
            Binary or grayscale preprocessed image.

        Returns
        -------
        dict with keys:
            bounding_box  – (x, y, w, h) or None
            confidence    – float 0-1
            method        – "contour_detection" | "full_image_fallback"
            display_roi   – cropped display region (np.ndarray)
            sub_regions   – dict with systolic / diastolic / pulse sub-arrays
        """
        h, w = image.shape[:2]
        total_area = h * w

        contours = self._find_contours(image)
        best = self._score_contours(contours, total_area)

        if best is not None:
            bbox, confidence = best
            method = "contour_detection"
            logger.debug(
                "Display detected at %s with confidence %.2f", bbox, confidence
            )
        else:
            bbox = (0, 0, w, h)
            confidence = 0.3
            method = "full_image_fallback"
            logger.warning(
                "No display region found; falling back to full image (conf=%.2f)",
                confidence,
            )

        x, y, bw, bh = bbox
        display_roi = image[y : y + bh, x : x + bw]
        sub_regions = self._segment_digit_regions(display_roi)

        return {
            "bounding_box": bbox,
            "confidence": confidence,
            "method": method,
            "display_roi": display_roi,
            "sub_regions": sub_regions,
        }

    def segment_digit_regions(self, display_roi: np.ndarray) -> dict:
        """Expose segmentation for external callers."""
        return self._segment_digit_regions(display_roi)

    # ── Private Helpers ─────────────────────────────────────────────────────

    @staticmethod
    def _find_contours(image: np.ndarray) -> list:
        """Return all external contours sorted by area (largest first)."""
        # Ensure binary
        if len(image.shape) == 3:
            image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        _, binary = cv2.threshold(image, 127, 255, cv2.THRESH_BINARY)

        contours, _ = cv2.findContours(
            binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        return sorted(contours, key=cv2.contourArea, reverse=True)

    def _score_contours(
        self, contours: list, total_area: int
    ) -> Optional[tuple]:
        """
        Evaluate each contour against display criteria.

        Returns
        -------
        (bounding_box, confidence) for the best match, or None.
        """
        best_score = -1.0
        best_bbox = None

        for cnt in contours[:10]:  # Only examine top-10 largest
            area = cv2.contourArea(cnt)
            if area < self.min_area_ratio * total_area:
                break  # Sorted by area, no point continuing

            x, y, cw, ch = cv2.boundingRect(cnt)
            if ch == 0:
                continue
            aspect = cw / ch

            if not (self.aspect_ratio_range[0] <= aspect <= self.aspect_ratio_range[1]):
                continue

            hull = cv2.convexHull(cnt)
            hull_area = cv2.contourArea(hull)
            solidity = area / hull_area if hull_area > 0 else 0
            if solidity < self.min_solidity:
                continue

            # Score: normalise area ratio + aspect centrality + solidity
            area_score = min(area / total_area / 0.5, 1.0)
            aspect_score = 1.0 - abs(aspect - 2.5) / 2.5   # peak at 2.5:1
            score = 0.4 * area_score + 0.3 * aspect_score + 0.3 * solidity

            if score > best_score:
                best_score = score
                best_bbox = (x, y, cw, ch)

        if best_bbox is None:
            return None
        # Clamp confidence to [0.3, 0.99]
        confidence = max(0.3, min(0.99, best_score))
        return best_bbox, confidence

    @staticmethod
    def _segment_digit_regions(display_roi: np.ndarray) -> dict:
        """
        Split the display ROI into three numeric sub-regions.

        Layout assumption (most Omron / A&D style monitors):
            ┌─────────────────────────────────┐
            │  [SYS top-left]   [PULSE right] │
            │  [DIA bottom-left]              │
            └─────────────────────────────────┘

        Returns
        -------
        dict  {systolic, diastolic, pulse}  each a NumPy sub-array.
        """
        h, w = display_roi.shape[:2]

        mid_x = int(w * 0.55)   # Vertical split between left/right panels
        mid_y = int(h * 0.50)   # Horizontal split between top/bottom

        systolic = display_roi[0:mid_y, 0:mid_x]
        diastolic = display_roi[mid_y:h, 0:mid_x]
        pulse = display_roi[0:h, mid_x:w]

        return {
            "systolic": systolic,
            "diastolic": diastolic,
            "pulse": pulse,
        }
