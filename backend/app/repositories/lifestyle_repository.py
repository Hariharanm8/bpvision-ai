from typing import List, Optional
from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from app.repositories.base import BaseRepository
from app.models.lifestyle import LifestyleEntry


class LifestyleRepository(BaseRepository[LifestyleEntry]):
    def __init__(self, db: AsyncSession):
        super().__init__(LifestyleEntry, db)

    async def get_user_entries(self, user_id: int, skip: int = 0, limit: int = 30) -> List[LifestyleEntry]:
        result = await self.db.execute(
            select(LifestyleEntry)
            .where(LifestyleEntry.user_id == user_id)
            .order_by(desc(LifestyleEntry.entry_date))
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def get_entry_for_date(self, user_id: int, entry_date: date) -> Optional[LifestyleEntry]:
        result = await self.db.execute(
            select(LifestyleEntry).where(
                LifestyleEntry.user_id == user_id,
                LifestyleEntry.entry_date == entry_date,
            )
        )
        return result.scalar_one_or_none()

    async def get_user_entry(self, entry_id: int, user_id: int) -> Optional[LifestyleEntry]:
        result = await self.db.execute(
            select(LifestyleEntry).where(
                LifestyleEntry.id == entry_id,
                LifestyleEntry.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    async def get_entries_in_range(self, user_id: int, date_from: date, date_to: date) -> List[LifestyleEntry]:
        result = await self.db.execute(
            select(LifestyleEntry).where(
                LifestyleEntry.user_id == user_id,
                LifestyleEntry.entry_date >= date_from,
                LifestyleEntry.entry_date <= date_to,
            ).order_by(LifestyleEntry.entry_date)
        )
        return list(result.scalars().all())
