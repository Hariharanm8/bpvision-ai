import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI

from app.api.v1.router import api_router
from app.config import settings
from app.core.middleware import setup_middleware, setup_rate_limiter

# Import models so SQLAlchemy relationships resolve during metadata creation.
from app.models import audit, lifestyle, medication, reading, report, user  # noqa: F401


logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("bpvision.backend")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("%s backend starting", settings.APP_NAME)
    yield
    logger.info("%s backend stopped", settings.APP_NAME)


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "REST API for BPVision AI: authentication, blood pressure readings, "
            "OCR orchestration, analytics, AI insights, medications, lifestyle, and reports."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    setup_middleware(app)
    setup_rate_limiter(app)
    app.include_router(api_router, prefix="/api/v1")

    @app.get("/", tags=["Health"])
    async def root():
        return {
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "status": "healthy",
            "docs": "/docs",
        }

    @app.get("/health", tags=["Health"])
    async def health():
        return {
            "status": "healthy",
            "service": "backend",
            "environment": settings.ENVIRONMENT,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    return app


app = create_app()
