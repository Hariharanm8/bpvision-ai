from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel


class TimeSeriesPoint(BaseModel):
    date: str
    systolic: Optional[float] = None
    diastolic: Optional[float] = None
    pulse: Optional[float] = None


class TrendsResponse(BaseModel):
    data: List[TimeSeriesPoint]
    period: str


class MovingAverageResponse(BaseModel):
    window_days: int
    data: List[TimeSeriesPoint]


class PredictionPoint(BaseModel):
    date: str
    systolic_pred: float
    diastolic_pred: float
    systolic_lower: float
    systolic_upper: float
    diastolic_lower: float
    diastolic_upper: float


class PredictionsResponse(BaseModel):
    predictions: List[PredictionPoint]
    model_r2: Optional[float] = None


class DistributionBucket(BaseModel):
    label: str
    count: int
    percentage: float


class DistributionResponse(BaseModel):
    systolic: List[DistributionBucket]
    diastolic: List[DistributionBucket]
    status: List[DistributionBucket]


class ScatterPoint(BaseModel):
    systolic: int
    diastolic: int
    status: str
    recorded_at: str


class ScatterResponse(BaseModel):
    data: List[ScatterPoint]


class CorrelationItem(BaseModel):
    factor: str
    correlation_systolic: float
    correlation_diastolic: float
    p_value: Optional[float] = None
    significance: str


class CorrelationsResponse(BaseModel):
    correlations: List[CorrelationItem]


class HeatmapCell(BaseModel):
    day_of_week: int  # 0=Monday
    hour: int
    avg_systolic: Optional[float]
    avg_diastolic: Optional[float]
    count: int


class HeatmapResponse(BaseModel):
    cells: List[HeatmapCell]
