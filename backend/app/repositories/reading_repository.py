from typing import Optional, List, Tuple
from datetime import datetime, date, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, desc, asc

from app.repositories.base import BaseRepository
from app.models.reading import Reading


class ReadingRepository(BaseRepository[Reading]):
    def __init__(self, db: AsyncSession):
        super().__init__(Reading, db)

    def _base_query(self, user_id: int):
        return select(Reading).where(
            Reading.user_id == user_id,
            Reading.deleted_at.is_(None),
        )

    async def get_user_reading(self, reading_id: int, user_id: int) -> Optional[Reading]:
        result = await self.db.execute(
            self._base_query(user_id).where(Reading.id == reading_id)
        )
        return result.scalar_one_or_none()

    async def list_readings(
        self,
        user_id: int,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        status: Optional[str] = None,
        source: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 20,
    ) -> Tuple[List[Reading], int]:
        q = self._base_query(user_id)
        if date_from:
            q = q.where(Reading.recorded_at >= date_from)
        if date_to:
            q = q.where(Reading.recorded_at <= date_to)
        if status:
            q = q.where(Reading.status == status)
        if source:
            q = q.where(Reading.source == source)
        if search:
            q = q.where(Reading.notes.ilike(f"%{search}%"))

        count_q = select(func.count()).select_from(q.subquery())
        total_result = await self.db.execute(count_q)
        total = total_result.scalar_one()

        data_result = await self.db.execute(
            q.order_by(desc(Reading.recorded_at)).offset(skip).limit(limit)
        )
        return list(data_result.scalars().all()), total

    async def get_readings_in_range(
        self, user_id: int, date_from: datetime, date_to: datetime
    ) -> List[Reading]:
        result = await self.db.execute(
            self._base_query(user_id)
            .where(Reading.recorded_at >= date_from, Reading.recorded_at <= date_to)
            .order_by(asc(Reading.recorded_at))
        )
        return list(result.scalars().all())

    async def get_all_readings_ordered(self, user_id: int) -> List[Reading]:
        result = await self.db.execute(
            self._base_query(user_id).order_by(asc(Reading.recorded_at))
        )
        return list(result.scalars().all())

    async def get_latest_reading(self, user_id: int) -> Optional[Reading]:
        result = await self.db.execute(
            self._base_query(user_id).order_by(desc(Reading.recorded_at)).limit(1)
        )
        return result.scalar_one_or_none()

    async def count_user_readings(self, user_id: int) -> int:
        result = await self.db.execute(
            select(func.count()).select_from(
                self._base_query(user_id).subquery()
            )
        )
        return result.scalar_one()

    async def get_readings_for_date(self, user_id: int, target_date: date) -> List[Reading]:
        start = datetime(target_date.year, target_date.month, target_date.day, 0, 0, 0, tzinfo=timezone.utc)
        end = start + timedelta(days=1)
        result = await self.db.execute(
            self._base_query(user_id).where(
                Reading.recorded_at >= start,
                Reading.recorded_at < end,
            )
        )
        return list(result.scalars().all())

    async def soft_delete(self, reading: Reading) -> Reading:
        reading.deleted_at = datetime.now(timezone.utc)
        self.db.add(reading)
        await self.db.flush()
        return reading

    async def get_avg_stats(self, user_id: int, date_from: datetime, date_to: datetime) -> dict:
        result = await self.db.execute(
            select(
                func.avg(Reading.systolic).label("avg_systolic"),
                func.avg(Reading.diastolic).label("avg_diastolic"),
                func.avg(Reading.pulse).label("avg_pulse"),
            ).where(
                Reading.user_id == user_id,
                Reading.deleted_at.is_(None),
                Reading.recorded_at >= date_from,
                Reading.recorded_at <= date_to,
            )
        )
        row = result.one()
        return {
            "avg_systolic": round(row.avg_systolic, 1) if row.avg_systolic else None,
            "avg_diastolic": round(row.avg_diastolic, 1) if row.avg_diastolic else None,
            "avg_pulse": round(row.avg_pulse, 1) if row.avg_pulse else None,
        }

    async def get_calendar_data(self, user_id: int, year: int, month: int) -> List[Reading]:
        import calendar
        start = datetime(year, month, 1, tzinfo=timezone.utc)
        _, last_day = calendar.monthrange(year, month)
        end = datetime(year, month, last_day, 23, 59, 59, tzinfo=timezone.utc)
        return await self.get_readings_in_range(user_id, start, end)
