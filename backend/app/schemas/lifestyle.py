from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel, ConfigDict


class LifestyleCreate(BaseModel):
    entry_date: date
    steps: Optional[int] = None
    exercise_minutes: Optional[int] = None
    exercise_type: Optional[str] = None
    sodium_mg: Optional[float] = None
    calories: Optional[int] = None
    water_ml: Optional[int] = None
    alcohol_units: Optional[float] = None
    caffeine_mg: Optional[float] = None
    sleep_hours: Optional[float] = None
    stress_level: Optional[int] = None
    smoking: bool = False
    cigarettes_count: Optional[int] = None
    weight_kg: Optional[float] = None
    notes: Optional[str] = None


class LifestyleUpdate(BaseModel):
    steps: Optional[int] = None
    exercise_minutes: Optional[int] = None
    exercise_type: Optional[str] = None
    sodium_mg: Optional[float] = None
    calories: Optional[int] = None
    water_ml: Optional[int] = None
    alcohol_units: Optional[float] = None
    caffeine_mg: Optional[float] = None
    sleep_hours: Optional[float] = None
    stress_level: Optional[int] = None
    smoking: Optional[bool] = None
    cigarettes_count: Optional[int] = None
    weight_kg: Optional[float] = None
    notes: Optional[str] = None


class LifestyleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    entry_date: date
    steps: Optional[int]
    exercise_minutes: Optional[int]
    exercise_type: Optional[str]
    sodium_mg: Optional[float]
    calories: Optional[int]
    water_ml: Optional[int]
    alcohol_units: Optional[float]
    caffeine_mg: Optional[float]
    sleep_hours: Optional[float]
    stress_level: Optional[int]
    smoking: bool
    cigarettes_count: Optional[int]
    weight_kg: Optional[float]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
