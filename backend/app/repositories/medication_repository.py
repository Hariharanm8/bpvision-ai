from typing import List, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from app.repositories.base import BaseRepository
from app.models.medication import Medication, MedicationLog


class MedicationRepository(BaseRepository[Medication]):
    def __init__(self, db: AsyncSession):
        super().__init__(Medication, db)

    async def get_user_medications(self, user_id: int, active_only: bool = False) -> List[Medication]:
        q = select(Medication).where(Medication.user_id == user_id)
        if active_only:
            q = q.where(Medication.is_active == True)
        result = await self.db.execute(q.order_by(desc(Medication.created_at)))
        return list(result.scalars().all())

    async def get_user_medication(self, medication_id: int, user_id: int) -> Optional[Medication]:
        result = await self.db.execute(
            select(Medication).where(Medication.id == medication_id, Medication.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def create_log(self, log: MedicationLog) -> MedicationLog:
        self.db.add(log)
        await self.db.flush()
        await self.db.refresh(log)
        return log

    async def get_logs(self, user_id: int, medication_id: Optional[int] = None) -> List[MedicationLog]:
        q = select(MedicationLog).where(MedicationLog.user_id == user_id)
        if medication_id:
            q = q.where(MedicationLog.medication_id == medication_id)
        result = await self.db.execute(q.order_by(desc(MedicationLog.logged_at)))
        return list(result.scalars().all())
