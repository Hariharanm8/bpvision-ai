from fastapi import APIRouter, Query

from app.dependencies import CurrentUser, DBSession
from app.schemas.ai import (
    ChatRequest,
    ChatResponse,
    HealthScoreResponse,
    InsightsResponse,
    RecommendationsResponse,
    RisksResponse,
)
from app.services.ai_service import AIService


router = APIRouter()


@router.get("/insights", response_model=InsightsResponse)
async def insights(current_user: CurrentUser, db: DBSession, days: int = Query(30, ge=7, le=365)):
    return await AIService(db).get_insights(current_user.id, days)


@router.get("/risks", response_model=RisksResponse)
async def risks(current_user: CurrentUser, db: DBSession):
    return await AIService(db).get_risks(current_user.id)


@router.get("/recommendations", response_model=RecommendationsResponse)
async def recommendations(current_user: CurrentUser, db: DBSession):
    return await AIService(db).get_recommendations(current_user.id)


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest, current_user: CurrentUser, db: DBSession):
    return await AIService(db).chat(current_user.id, payload)


@router.get("/health-score", response_model=HealthScoreResponse)
async def health_score(current_user: CurrentUser, db: DBSession):
    return await AIService(db).get_health_score(current_user.id)
