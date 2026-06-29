from datetime import datetime, date
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict


class ReadingCreate(BaseModel):
    systolic: int = Field(ge=50, le=300)
    diastolic: int = Field(ge=30, le=200)
    pulse: Optional[int] = Field(default=None, ge=30, le=250)
    notes: Optional[str] = None
    source: str = Field(default="manual")
    arm: Optional[str] = None
    position: Optional[str] = None
    recorded_at: Optional[datetime] = None
    ocr_job_id: Optional[str] = None


class ReadingUpdate(BaseModel):
    systolic: Optional[int] = Field(default=None, ge=50, le=300)
    diastolic: Optional[int] = Field(default=None, ge=30, le=200)
    pulse: Optional[int] = Field(default=None, ge=30, le=250)
    notes: Optional[str] = None
    arm: Optional[str] = None
    position: Optional[str] = None
    recorded_at: Optional[datetime] = None


class ReadingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    systolic: int
    diastolic: int
    pulse: Optional[int]
    status: str
    notes: Optional[str]
    source: str
    arm: Optional[str]
    position: Optional[str]
    ocr_job_id: Optional[str]
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class ReadingListResponse(BaseModel):
    items: List[ReadingResponse]
    total: int
    page: int
    size: int
    pages: int


class ReadingStats(BaseModel):
    today_avg: Optional[Dict[str, float]] = None
    week_avg: Optional[Dict[str, float]] = None
    month_avg: Optional[Dict[str, float]] = None
    year_avg: Optional[Dict[str, float]] = None
    all_time_avg: Optional[Dict[str, float]] = None
    highest: Optional[ReadingResponse] = None
    lowest: Optional[ReadingResponse] = None
    avg_pulse: Optional[float] = None
    total_count: int = 0
    streak: int = 0
    trend: str = "stable"
    last_reading: Optional[ReadingResponse] = None
    status_distribution: Dict[str, int] = {}


class CalendarResponse(BaseModel):
    calendar: Dict[str, str]  # {"2024-01-15": "normal", ...}
