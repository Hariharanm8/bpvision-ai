from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class MedicationCreate(BaseModel):
    name: str
    dosage: Optional[str] = None
    frequency: str = "daily"
    times_of_day: Optional[str] = None
    instructions: Optional[str] = None
    prescribing_doctor: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class MedicationUpdate(BaseModel):
    name: Optional[str] = None
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    times_of_day: Optional[str] = None
    instructions: Optional[str] = None
    prescribing_doctor: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    is_active: Optional[bool] = None


class MedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    dosage: Optional[str]
    frequency: str
    times_of_day: Optional[str]
    instructions: Optional[str]
    prescribing_doctor: Optional[str]
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class MedicationLogCreate(BaseModel):
    status: str = "taken"  # taken | missed | skipped
    logged_at: Optional[datetime] = None
    notes: Optional[str] = None


class MedicationLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    medication_id: int
    user_id: int
    status: str
    logged_at: datetime
    notes: Optional[str]
    created_at: datetime


class AdherenceStats(BaseModel):
    total_expected: int
    total_taken: int
    total_missed: int
    adherence_rate: float  # 0-100
    by_medication: List[dict]
