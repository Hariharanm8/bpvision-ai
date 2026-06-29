from datetime import datetime
from math import ceil
from typing import Optional

from fastapi import APIRouter, Query, Response, status

from app.dependencies import CurrentUser, DBSession
from app.schemas.reading import (
    CalendarResponse,
    ReadingCreate,
    ReadingListResponse,
    ReadingResponse,
    ReadingStats,
    ReadingUpdate,
)
from app.services.reading_service import ReadingService


router = APIRouter()


@router.post("/", response_model=ReadingResponse, status_code=status.HTTP_201_CREATED)
async def create_reading(payload: ReadingCreate, current_user: CurrentUser, db: DBSession):
    return await ReadingService(db).create_reading(current_user.id, payload)


@router.get("/", response_model=ReadingListResponse)
async def list_readings(
    current_user: CurrentUser,
    db: DBSession,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    source: Optional[str] = None,
    search: Optional[str] = None,
):
    skip = (page - 1) * size
    items, total = await ReadingService(db).list_readings(
        current_user.id,
        date_from=date_from,
        date_to=date_to,
        status=status_filter,
        source=source,
        search=search,
        skip=skip,
        limit=size,
    )
    return ReadingListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=ceil(total / size) if total else 0,
    )


@router.get("/stats", response_model=ReadingStats)
async def stats(current_user: CurrentUser, db: DBSession):
    return await ReadingService(db).get_stats(current_user.id)


@router.get("/calendar", response_model=CalendarResponse)
async def calendar(
    current_user: CurrentUser,
    db: DBSession,
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
):
    return await ReadingService(db).get_calendar(current_user.id, year, month)


@router.get("/{reading_id}", response_model=ReadingResponse)
async def get_reading(reading_id: int, current_user: CurrentUser, db: DBSession):
    return await ReadingService(db).get_reading(reading_id, current_user.id)


@router.put("/{reading_id}", response_model=ReadingResponse)
async def update_reading(
    reading_id: int,
    payload: ReadingUpdate,
    current_user: CurrentUser,
    db: DBSession,
):
    return await ReadingService(db).update_reading(reading_id, current_user.id, payload)


@router.delete("/{reading_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reading(reading_id: int, current_user: CurrentUser, db: DBSession):
    await ReadingService(db).delete_reading(reading_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
