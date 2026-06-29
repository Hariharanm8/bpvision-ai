from fastapi import APIRouter, Query

from app.dependencies import CurrentUser, DBSession
from app.schemas.analytics import (
    CorrelationsResponse,
    DistributionResponse,
    HeatmapResponse,
    MovingAverageResponse,
    PredictionsResponse,
    ScatterResponse,
    TrendsResponse,
)
from app.services.analytics_service import AnalyticsService


router = APIRouter()


@router.get("/trends", response_model=TrendsResponse)
async def trends(current_user: CurrentUser, db: DBSession, period: str = Query("30d")):
    return await AnalyticsService(db).get_trends(current_user.id, period)


@router.get("/moving-averages", response_model=MovingAverageResponse)
async def moving_averages(current_user: CurrentUser, db: DBSession, window: int = Query(7, ge=2, le=90)):
    return await AnalyticsService(db).get_moving_average(current_user.id, window)


@router.get("/predictions", response_model=PredictionsResponse)
async def predictions(current_user: CurrentUser, db: DBSession):
    return await AnalyticsService(db).get_predictions(current_user.id)


@router.get("/distributions", response_model=DistributionResponse)
async def distributions(current_user: CurrentUser, db: DBSession):
    return await AnalyticsService(db).get_distribution(current_user.id)


@router.get("/scatter", response_model=ScatterResponse)
async def scatter(current_user: CurrentUser, db: DBSession):
    return await AnalyticsService(db).get_scatter(current_user.id)


@router.get("/correlations", response_model=CorrelationsResponse)
async def correlations(current_user: CurrentUser, db: DBSession):
    return await AnalyticsService(db).get_correlations(current_user.id)


@router.get("/heatmap", response_model=HeatmapResponse)
async def heatmap(current_user: CurrentUser, db: DBSession):
    return await AnalyticsService(db).get_heatmap(current_user.id)
