"""
BPVision AI Pipeline — FastAPI Microservice Entry Point

Starts the FastAPI app on port 8001 (configurable via API_PORT env var).
Set MOCK_OCR=true to run without downloading PaddleOCR models.
"""

import logging

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import API_HOST, API_PORT, API_RELOAD, DEBUG
from app.api.routes import router

# ─── Logging ─────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.DEBUG if DEBUG else logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("bpvision.main")

# ─── App Factory ─────────────────────────────────────────────────────────────

def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="BPVision AI Pipeline",
        description=(
            "Blood Pressure Monitor OCR + Analytics microservice. "
            "Extracts SYS/DIA/Pulse from device photos and provides "
            "trend analysis, risk detection, and AI-generated insights."
        ),
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # ── CORS ──────────────────────────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],          # Tighten in production
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Routes ────────────────────────────────────────────────────────────────
    app.include_router(router, prefix="/api/v1")

    # ── Startup / Shutdown ────────────────────────────────────────────────────
    @app.on_event("startup")
    async def startup_event():
        from app.config import MOCK_OCR
        logger.info("BPVision AI Pipeline starting up …")
        logger.info("OCR mode: %s", "MOCK" if MOCK_OCR else "LIVE (PaddleOCR)")

    @app.on_event("shutdown")
    async def shutdown_event():
        logger.info("BPVision AI Pipeline shutting down.")

    # ── Health check root ─────────────────────────────────────────────────────
    @app.get("/", tags=["Health"])
    async def root():
        return {
            "service": "BPVision AI Pipeline",
            "version": "1.0.0",
            "status": "healthy",
        }

    @app.get("/health", tags=["Health"])
    async def health():
        from app.config import MOCK_OCR
        return {
            "status": "healthy",
            "ocr_mode": "mock" if MOCK_OCR else "live",
        }

    return app


app = create_app()


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=API_HOST,
        port=API_PORT,
        reload=API_RELOAD,
        log_level="debug" if DEBUG else "info",
    )
