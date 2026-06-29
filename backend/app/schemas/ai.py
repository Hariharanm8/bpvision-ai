from typing import List, Optional, Dict, Any
from pydantic import BaseModel


class InsightItem(BaseModel):
    category: str
    title: str
    description: str
    severity: str = "info"  # info | warning | critical


class InsightsResponse(BaseModel):
    insights: List[InsightItem]
    generated_at: str
    period_days: int


class RiskItem(BaseModel):
    risk_name: str
    risk_score: float  # 0-100
    level: str  # low | moderate | high | critical
    description: str
    recommendation: str


class RisksResponse(BaseModel):
    overall_risk_score: float
    risks: List[RiskItem]


class RecommendationItem(BaseModel):
    category: str
    priority: str  # high | medium | low
    title: str
    description: str
    action: str


class RecommendationsResponse(BaseModel):
    recommendations: List[RecommendationItem]


class HealthScoreBreakdown(BaseModel):
    bp_stability_score: float
    consistency_score: float
    trend_score: float
    pulse_score: float


class HealthScoreResponse(BaseModel):
    score: float  # 0-100
    grade: str  # A, B, C, D, F
    breakdown: HealthScoreBreakdown
    interpretation: str


class ChatMessage(BaseModel):
    role: str  # user | assistant
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = None


class ChatResponse(BaseModel):
    reply: str
    intent: str
    suggestions: List[str] = []
