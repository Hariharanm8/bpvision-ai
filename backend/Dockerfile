# ============================================================
# BPVision AI — Backend Dockerfile
# Runtime: Python 3.11 / FastAPI / uvicorn
# ============================================================

FROM python:3.11-slim AS base

WORKDIR /app

# System dependencies for psycopg2 / asyncpg, OpenCV (lightweight)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev \
    gcc \
    curl \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# ── Dependencies (cached layer) ──
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# ── Source code ──
COPY . .

# Create non-root user for security
RUN addgroup --system bpvision && adduser --system --group bpvision \
    && chown -R bpvision:bpvision /app
USER bpvision

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

EXPOSE 8000

# Production: no --reload, multiple workers
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2", "--proxy-headers"]
