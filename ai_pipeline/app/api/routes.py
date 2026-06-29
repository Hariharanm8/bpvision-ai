from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.analytics.classifier import BPClassifier
from app.analytics.health_score import calculate_health_score
from app.analytics.predictor import BPPredictor
from app.analytics.risk_detector import RiskDetector
from app.analytics.trend_analyzer import TrendAnalyzer
from app.ocr.pipeline import BPOCRPipeline


router = APIRouter()
ocr_pipeline = BPOCRPipeline()
classifier = BPClassifier()


class ReadingInput(BaseModel):
    systolic: int = Field(ge=50, le=300)
    diastolic: int = Field(ge=30, le=200)
    pulse: int | None = Field(default=None, ge=30, le=250)


class ReadingsInput(BaseModel):
    readings: list[dict]


@router.post("/ocr/extract")
async def extract_reading(file: UploadFile = File(...)):
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image upload")
    try:
        return ocr_pipeline.process_image_bytes(image_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/analytics/classify")
async def classify(payload: ReadingInput):
    return classifier.classify(payload.systolic, payload.diastolic, payload.pulse)


@router.post("/analytics/trends")
async def analyze_trends(payload: ReadingsInput):
    return TrendAnalyzer().analyze(payload.readings)


@router.post("/analytics/predict")
async def predict(payload: ReadingsInput):
    return BPPredictor().predict(payload.readings)


@router.post("/analytics/risks")
async def risks(payload: ReadingsInput):
    return RiskDetector().detect(payload.readings)


@router.post("/analytics/health-score")
async def health_score(payload: ReadingsInput):
    return calculate_health_score(payload.readings)
