from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class ReportGenerateRequest(BaseModel):
    report_type: str  # daily | weekly | monthly | doctor
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    file_format: str = "pdf"


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    report_type: str
    status: str
    file_format: str
    error_message: Optional[str]
    date_from: Optional[datetime]
    date_to: Optional[datetime]
    created_at: datetime
    completed_at: Optional[datetime]


class ReportStatusResponse(BaseModel):
    id: int
    status: str
    progress_pct: Optional[int] = None
    error_message: Optional[str] = None
