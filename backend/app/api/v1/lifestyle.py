from datetime import date, datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.dependencies import CurrentUser, DBSession
from app.models.lifestyle import LifestyleEntry
from app.repositories.lifestyle_repository import LifestyleRepository
from app.schemas.lifestyle import LifestyleCreate, LifestyleResponse, LifestyleUpdate


router = APIRouter()


@router.get("/", response_model=List[LifestyleResponse])
async def list_entries(
    current_user: CurrentUser,
    db: DBSession,
    skip: int = Query(0, ge=0),
    limit: int = Query(30, ge=1, le=180),
):
    return await LifestyleRepository(db).get_user_entries(current_user.id, skip, limit)


@router.post("/", response_model=LifestyleResponse, status_code=status.HTTP_201_CREATED)
async def upsert_entry(payload: LifestyleCreate, current_user: CurrentUser, db: DBSession):
    repo = LifestyleRepository(db)
    existing = await repo.get_entry_for_date(current_user.id, payload.entry_date)
    if existing:
        for key, value in payload.model_dump(exclude={"entry_date"}).items():
            setattr(existing, key, value)
        existing.updated_at = datetime.now(timezone.utc)
        db.add(existing)
        await db.flush()
        await db.refresh(existing)
        return existing
    entry = LifestyleEntry(user_id=current_user.id, **payload.model_dump())
    return await repo.create(entry)


@router.get("/range", response_model=List[LifestyleResponse])
async def range_entries(
    current_user: CurrentUser,
    db: DBSession,
    date_from: date,
    date_to: date,
):
    return await LifestyleRepository(db).get_entries_in_range(current_user.id, date_from, date_to)


@router.get("/{entry_id}", response_model=LifestyleResponse)
async def get_entry(entry_id: int, current_user: CurrentUser, db: DBSession):
    entry = await LifestyleRepository(db).get_user_entry(entry_id, current_user.id)
    if not entry:
        raise HTTPException(status_code=404, detail="Lifestyle entry not found")
    return entry


@router.put("/{entry_id}", response_model=LifestyleResponse)
async def update_entry(
    entry_id: int,
    payload: LifestyleUpdate,
    current_user: CurrentUser,
    db: DBSession,
):
    entry = await LifestyleRepository(db).get_user_entry(entry_id, current_user.id)
    if not entry:
        raise HTTPException(status_code=404, detail="Lifestyle entry not found")
    for key, value in payload.model_dump(exclude_none=True).items():
        setattr(entry, key, value)
    entry.updated_at = datetime.now(timezone.utc)
    db.add(entry)
    await db.flush()
    await db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(entry_id: int, current_user: CurrentUser, db: DBSession):
    repo = LifestyleRepository(db)
    entry = await repo.get_user_entry(entry_id, current_user.id)
    if not entry:
        raise HTTPException(status_code=404, detail="Lifestyle entry not found")
    await repo.delete(entry)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
