from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.dependencies import CurrentUser, DBSession
from app.models.medication import Medication, MedicationLog
from app.repositories.medication_repository import MedicationRepository
from app.schemas.medication import (
    AdherenceStats,
    MedicationCreate,
    MedicationLogCreate,
    MedicationLogResponse,
    MedicationResponse,
    MedicationUpdate,
)


router = APIRouter()


@router.get("/", response_model=List[MedicationResponse])
async def list_medications(
    current_user: CurrentUser,
    db: DBSession,
    active_only: bool = Query(False),
):
    return await MedicationRepository(db).get_user_medications(current_user.id, active_only)


@router.post("/", response_model=MedicationResponse, status_code=status.HTTP_201_CREATED)
async def create_medication(payload: MedicationCreate, current_user: CurrentUser, db: DBSession):
    med = Medication(user_id=current_user.id, **payload.model_dump())
    return await MedicationRepository(db).create(med)


@router.get("/logs/recent", response_model=List[MedicationLogResponse])
async def list_logs(
    current_user: CurrentUser,
    db: DBSession,
    medication_id: Optional[int] = None,
):
    return await MedicationRepository(db).get_logs(current_user.id, medication_id)


@router.get("/adherence/stats", response_model=AdherenceStats)
async def adherence_stats(current_user: CurrentUser, db: DBSession):
    repo = MedicationRepository(db)
    meds = await repo.get_user_medications(current_user.id, active_only=True)
    logs = await repo.get_logs(current_user.id)
    by_medication = []
    total_taken = 0
    total_missed = 0
    for med in meds:
        med_logs = [log for log in logs if log.medication_id == med.id]
        taken = sum(1 for log in med_logs if log.status == "taken")
        missed = sum(1 for log in med_logs if log.status == "missed")
        total_taken += taken
        total_missed += missed
        expected = max(len(med_logs), taken + missed)
        by_medication.append(
            {
                "medication_id": med.id,
                "name": med.name,
                "taken": taken,
                "missed": missed,
                "adherence_rate": round(taken / expected * 100, 1) if expected else 0,
            }
        )
    total_expected = total_taken + total_missed
    return AdherenceStats(
        total_expected=total_expected,
        total_taken=total_taken,
        total_missed=total_missed,
        adherence_rate=round(total_taken / total_expected * 100, 1) if total_expected else 0,
        by_medication=by_medication,
    )


@router.get("/{medication_id}", response_model=MedicationResponse)
async def get_medication(medication_id: int, current_user: CurrentUser, db: DBSession):
    med = await MedicationRepository(db).get_user_medication(medication_id, current_user.id)
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    return med


@router.put("/{medication_id}", response_model=MedicationResponse)
async def update_medication(
    medication_id: int,
    payload: MedicationUpdate,
    current_user: CurrentUser,
    db: DBSession,
):
    repo = MedicationRepository(db)
    med = await repo.get_user_medication(medication_id, current_user.id)
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    for key, value in payload.model_dump(exclude_none=True).items():
        setattr(med, key, value)
    med.updated_at = datetime.now(timezone.utc)
    db.add(med)
    await db.flush()
    await db.refresh(med)
    return med


@router.delete("/{medication_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_medication(medication_id: int, current_user: CurrentUser, db: DBSession):
    repo = MedicationRepository(db)
    med = await repo.get_user_medication(medication_id, current_user.id)
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    await repo.delete(med)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{medication_id}/logs", response_model=MedicationLogResponse, status_code=status.HTTP_201_CREATED)
async def log_medication(
    medication_id: int,
    payload: MedicationLogCreate,
    current_user: CurrentUser,
    db: DBSession,
):
    repo = MedicationRepository(db)
    med = await repo.get_user_medication(medication_id, current_user.id)
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    log = MedicationLog(
        medication_id=medication_id,
        user_id=current_user.id,
        status=payload.status,
        logged_at=payload.logged_at or datetime.now(timezone.utc),
        notes=payload.notes,
    )
    return await repo.create_log(log)

