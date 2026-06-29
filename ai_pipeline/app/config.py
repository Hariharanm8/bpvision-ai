"""
BPVision AI Pipeline — Configuration
Reads environment variables for runtime configuration.
"""

import os
from pathlib import Path

# ─── OCR Settings ────────────────────────────────────────────────────────────
MOCK_OCR: bool = os.getenv("MOCK_OCR", "false").lower() in ("true", "1", "yes")
OCR_LANG: str = os.getenv("OCR_LANG", "en")
OCR_USE_ANGLE_CLS: bool = os.getenv("OCR_USE_ANGLE_CLS", "false").lower() in ("true", "1")
OCR_USE_GPU: bool = os.getenv("OCR_USE_GPU", "false").lower() in ("true", "1")

# ─── Image Preprocessing ─────────────────────────────────────────────────────
MAX_IMAGE_WIDTH: int = int(os.getenv("MAX_IMAGE_WIDTH", "1200"))
CLAHE_CLIP_LIMIT: float = float(os.getenv("CLAHE_CLIP_LIMIT", "3.0"))
CLAHE_TILE_GRID: int = int(os.getenv("CLAHE_TILE_GRID", "8"))

# ─── Analytics Settings ───────────────────────────────────────────────────────
MIN_READINGS_FOR_PROPHET: int = int(os.getenv("MIN_READINGS_FOR_PROPHET", "30"))
FORECAST_DAYS: int = int(os.getenv("FORECAST_DAYS", "30"))
TREND_WINDOW_DAYS: int = int(os.getenv("TREND_WINDOW_DAYS", "30"))

# ─── API Settings ─────────────────────────────────────────────────────────────
API_HOST: str = os.getenv("API_HOST", "0.0.0.0")
API_PORT: int = int(os.getenv("API_PORT", "8001"))
API_RELOAD: bool = os.getenv("API_RELOAD", "false").lower() in ("true", "1")
DEBUG: bool = os.getenv("DEBUG", "false").lower() in ("true", "1")

# ─── File Storage ─────────────────────────────────────────────────────────────
UPLOAD_DIR: Path = Path(os.getenv("UPLOAD_DIR", "/tmp/bpvision_uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "10"))

# ─── BP Clinical Thresholds (ACC/AHA 2017) ────────────────────────────────────
BP_NORMAL_SYS_MAX = 120
BP_NORMAL_DIA_MAX = 80
BP_ELEVATED_SYS_MAX = 129
BP_STAGE1_SYS_MAX = 139
BP_STAGE1_DIA_MAX = 89
BP_CRISIS_SYS_MIN = 180
BP_CRISIS_DIA_MIN = 120
BP_HYPOTENSION_SYS_MAX = 90
BP_HYPOTENSION_DIA_MAX = 60

# Validation ranges
VALIDATION_SYS_MIN = 60
VALIDATION_SYS_MAX = 300
VALIDATION_DIA_MIN = 40
VALIDATION_DIA_MAX = 200
VALIDATION_PULSE_MIN = 30
VALIDATION_PULSE_MAX = 250
VALIDATION_PULSE_PRESSURE_MIN = 20
VALIDATION_PULSE_PRESSURE_MAX = 100
