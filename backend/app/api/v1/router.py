from fastapi import APIRouter

from app.api.v1 import ai, analytics, auth, lifestyle, medications, ocr, readings, reports


api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(readings.router, prefix="/readings", tags=["Readings"])
api_router.include_router(ocr.router, prefix="/ocr", tags=["OCR"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(ai.router, prefix="/ai", tags=["AI"])
api_router.include_router(medications.router, prefix="/medications", tags=["Medications"])
api_router.include_router(lifestyle.router, prefix="/lifestyle", tags=["Lifestyle"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
