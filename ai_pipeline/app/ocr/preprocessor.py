"""
BPVision — OCR Image Preprocessor
==================================
Prepares a raw blood pressure monitor photo for OCR text extraction.

Pipeline steps
--------------
1. Resize to standard width (≤ MAX_IMAGE_WIDTH px), preserving aspect ratio.
2. Convert to grayscale.
3. CLAHE contrast enhancement (combats low-light / glare / LCD reflections).
4. Gaussian blur for high-frequency noise reduction.
5. Otsu's adaptive thresholding → binarisation.
6. Morphological close+open to clean digit segments.
7. Automatic perspective correction if display region is found skewed.

All intermediate images are returned for debugging / visualisation.
"""

from __future__ import annotations

import logging
from typing import Optional

import cv2
import numpy as np

from app.config import (
    CLAHE_CLIP_LIMIT,
    CLAHE_TILE_GRID,
    MAX_IMAGE_WIDTH,
)

logger = logging.getLogger("bpvision.ocr.preprocessor")


class BPImagePreprocessor:
    """
    Prepares a raw BP monitor image for OCR.

    Parameters
    ----------
    max_width : int
        Maximum width (pixels) the image will be resized to.
    clahe_clip_limit : float
        Contrast limit for CLAHE.  Higher = more contrast enhancement.
    clahe_tile_grid : int
        CLAHE tile grid size (clahe_tile_grid × clahe_tile_grid).
    """

    def __init__(
        self,
        max_width: int = MAX_IMAGE_WIDTH,
        clahe_clip_limit: float = CLAHE_CLIP_LIMIT,
        clahe_tile_grid: int = CLAHE_TILE_GRID,
    ) -> None:
        self.max_width = max_width
        self.clahe = cv2.createCLAHE(
            clipLimit=clahe_clip_limit,
            tileGridSize=(clahe_tile_grid, clahe_tile_grid),
        )

    # ── Public API ──────────────────────────────────────────────────────────

    def preprocess(self, image: np.ndarray) -> dict:
        """
        Run the full preprocessing pipeline.

        Parameters
        ----------
        image : np.ndarray
            Input image as a NumPy array (BGR, as returned by cv2.imread).

        Returns
        -------
        dict with keys:
            original          – the (possibly resized) original colour image
            grayscale         – greyscale version
            clahe_enhanced    – after CLAHE contrast enhancement
            blurred           – after Gaussian blur
            binary            – after Otsu binarisation
            morphed           – after morphological clean-up
            perspective_corrected – perspective-corrected image (may equal morphed
                                    if no perspective distortion was detected)
            preprocessed      – final image to feed into OCR (== perspective_corrected)
            scale_factor      – float: how much the image was scaled from original
            metadata          – dict with processing notes / warnings
        """
        metadata: dict = {"warnings": [], "steps_applied": []}

        if image is None or image.size == 0:
            raise ValueError("Input image is empty or None.")

        # 1. Resize
        resized, scale = self._resize(image)
        metadata["scale_factor"] = scale
        metadata["steps_applied"].append("resize")

        # 2. Grayscale
        gray = self._to_grayscale(resized)
        metadata["steps_applied"].append("grayscale")

        # 3. CLAHE contrast enhancement
        clahe_img = self._apply_clahe(gray)
        metadata["steps_applied"].append("clahe")

        # 4. Gaussian blur
        blurred = self._gaussian_blur(clahe_img)
        metadata["steps_applied"].append("gaussian_blur")

        # 5. Otsu binarisation
        binary = self._otsu_threshold(blurred)
        metadata["steps_applied"].append("otsu_threshold")

        # 6. Morphological clean-up
        morphed = self._morphological_ops(binary)
        metadata["steps_applied"].append("morphological_ops")

        # 7. Perspective correction
        perspective_corrected, corrected = self._perspective_correct(morphed, gray)
        if corrected:
            metadata["steps_applied"].append("perspective_correction")
        else:
            metadata["warnings"].append(
                "No skewed display region detected; skipping perspective correction."
            )

        return {
            "original": resized,
            "grayscale": gray,
            "clahe_enhanced": clahe_img,
            "blurred": blurred,
            "binary": binary,
            "morphed": morphed,
            "perspective_corrected": perspective_corrected,
            "preprocessed": perspective_corrected,
            "scale_factor": scale,
            "metadata": metadata,
        }

    # ── Private Helpers ─────────────────────────────────────────────────────

    def _resize(self, image: np.ndarray) -> tuple[np.ndarray, float]:
        """Resize image so width ≤ max_width, preserve aspect ratio."""
        h, w = image.shape[:2]
        if w <= self.max_width:
            return image.copy(), 1.0
        scale = self.max_width / w
        new_w = self.max_width
        new_h = int(h * scale)
        resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)
        logger.debug("Resized %dx%d → %dx%d (scale=%.3f)", w, h, new_w, new_h, scale)
        return resized, scale

    @staticmethod
    def _to_grayscale(image: np.ndarray) -> np.ndarray:
        """Convert BGR image to grayscale."""
        if len(image.shape) == 2:
            return image  # already grayscale
        return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    def _apply_clahe(self, gray: np.ndarray) -> np.ndarray:
        """Apply CLAHE for local contrast enhancement."""
        return self.clahe.apply(gray)

    @staticmethod
    def _gaussian_blur(image: np.ndarray, ksize: int = 3) -> np.ndarray:
        """Apply Gaussian blur to reduce sensor/compression noise."""
        return cv2.GaussianBlur(image, (ksize, ksize), 0)

    @staticmethod
    def _otsu_threshold(blurred: np.ndarray) -> np.ndarray:
        """
        Binarise the image using Otsu's automatic threshold selection.
        Returns a binary image (0 / 255).
        """
        _, binary = cv2.threshold(
            blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU
        )
        return binary

    @staticmethod
    def _morphological_ops(binary: np.ndarray) -> np.ndarray:
        """
        Morphological close (fills small holes in digits) followed by
        open (removes isolated noise pixels).
        """
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
        closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=1)
        opened = cv2.morphologyEx(closed, cv2.MORPH_OPEN, kernel, iterations=1)
        return opened

    @staticmethod
    def _perspective_correct(
        binary: np.ndarray, gray: np.ndarray
    ) -> tuple[np.ndarray, bool]:
        """
        Detect whether the display region is perspectively distorted and correct it.

        Strategy
        --------
        • Find the largest rectangular contour in the binary image.
        • If the contour has a good aspect ratio for a BP display (width > height,
          area > 10 % of frame) apply a 4-point perspective warp.
        • Otherwise return the binary image unchanged.

        Returns
        -------
        (corrected_image, was_corrected)
        """
        h, w = binary.shape[:2]
        contours, _ = cv2.findContours(
            binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        if not contours:
            return binary, False

        # Sort by area descending
        contours = sorted(contours, key=cv2.contourArea, reverse=True)

        for contour in contours[:5]:
            area = cv2.contourArea(contour)
            if area < 0.05 * h * w:
                continue

            peri = cv2.arcLength(contour, True)
            approx = cv2.approxPolyDP(contour, 0.02 * peri, True)

            if len(approx) == 4:
                pts = approx.reshape(4, 2).astype(np.float32)
                # Order: top-left, top-right, bottom-right, bottom-left
                pts = BPImagePreprocessor._order_points(pts)

                (tl, tr, br, bl) = pts
                width = max(
                    int(np.linalg.norm(br - bl)),
                    int(np.linalg.norm(tr - tl)),
                )
                height = max(
                    int(np.linalg.norm(tr - br)),
                    int(np.linalg.norm(tl - bl)),
                )

                if width < 50 or height < 20:
                    continue

                dst = np.array(
                    [[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]],
                    dtype=np.float32,
                )
                M = cv2.getPerspectiveTransform(pts, dst)
                warped = cv2.warpPerspective(binary, M, (width, height))
                logger.debug(
                    "Perspective correction applied: %dx%d → %dx%d",
                    w, h, width, height,
                )
                return warped, True

        return binary, False

    @staticmethod
    def _order_points(pts: np.ndarray) -> np.ndarray:
        """
        Order 4 corner points as: top-left, top-right, bottom-right, bottom-left.
        """
        rect = np.zeros((4, 2), dtype=np.float32)
        s = pts.sum(axis=1)
        rect[0] = pts[np.argmin(s)]   # top-left has smallest x+y
        rect[2] = pts[np.argmax(s)]   # bottom-right has largest x+y
        diff = np.diff(pts, axis=1)
        rect[1] = pts[np.argmin(diff)]  # top-right: smallest y-x
        rect[3] = pts[np.argmax(diff)]  # bottom-left: largest y-x
        return rect
