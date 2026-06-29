# ============================================================
# BPVision AI — AI Pipeline Dockerfile
# Runtime: Python 3.11 / FastAPI / PaddleOCR + OpenCV
# ============================================================

FROM python:3.11-slim AS base

WORKDIR /app

# System dependencies required by OpenCV and PaddleOCR
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    curl \
    wget \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# ── Dependencies (cached layer) ──
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# Create models directory for PaddleOCR cache
RUN mkdir -p /app/models /app/uploads

# ── Source code ──
COPY . .

# Non-root user
RUN addgroup --system bpvision && adduser --system --group bpvision \
    && chown -R bpvision:bpvision /app
USER bpvision

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8001/health || exit 1

EXPOSE 8001

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001", "--workers", "1"]
