from datetime import datetime, timedelta, timezone, date
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.reading import Reading
from app.repositories.reading_repository import ReadingRepository
from app.schemas.reading import ReadingCreate, ReadingUpdate, ReadingStats, CalendarResponse


def classify_bp(systolic: int, diastolic: int) -> str:
    """ACC/AHA 2017 BP classification."""
    if systolic > 180 or diastolic > 120:
        return "hypertensive_crisis"
    if systolic >= 140 or diastolic >= 90:
        return "stage_2"
    if systolic >= 130 or diastolic >= 80:
        return "stage_1"
    if 120 <= systolic <= 129 and diastolic < 80:
        return "elevated"
    if systolic < 90 or diastolic < 60:
        return "hypotension"
    return "normal"


class ReadingService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = ReadingRepository(db)

    async def create_reading(self, user_id: int, data: ReadingCreate) -> Reading:
        recorded_at = data.recorded_at or datetime.now(timezone.utc)
        status_label = classify_bp(data.systolic, data.diastolic)
        reading = Reading(
            user_id=user_id,
            systolic=data.systolic,
            diastolic=data.diastolic,
            pulse=data.pulse,
            notes=data.notes,
            source=data.source,
            arm=data.arm,
            position=data.position,
            ocr_job_id=data.ocr_job_id,
            recorded_at=recorded_at,
            status=status_label,
        )
        return await self.repo.create(reading)

    async def list_readings(self, user_id: int, **kwargs):
        return await self.repo.list_readings(user_id, **kwargs)

    async def get_reading(self, reading_id: int, user_id: int) -> Reading:
        reading = await self.repo.get_user_reading(reading_id, user_id)
        if not reading:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading not found")
        return reading

    async def update_reading(self, reading_id: int, user_id: int, data: ReadingUpdate) -> Reading:
        reading = await self.get_reading(reading_id, user_id)
        update_data = data.model_dump(exclude_none=True)
        for key, value in update_data.items():
            setattr(reading, key, value)
        # Re-classify if systolic/diastolic changed
        if "systolic" in update_data or "diastolic" in update_data:
            reading.status = classify_bp(reading.systolic, reading.diastolic)
        reading.updated_at = datetime.now(timezone.utc)
        self.db.add(reading)
        await self.db.flush()
        await self.db.refresh(reading)
        return reading

    async def delete_reading(self, reading_id: int, user_id: int) -> None:
        reading = await self.get_reading(reading_id, user_id)
        await self.repo.soft_delete(reading)

    async def get_stats(self, user_id: int) -> ReadingStats:
        now = datetime.now(timezone.utc)
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        week_start = now - timedelta(days=7)
        month_start = now - timedelta(days=30)
        year_start = now - timedelta(days=365)

        async def avg_for_range(start, end):
            return await self.repo.get_avg_stats(user_id, start, end)

        today_avg = await avg_for_range(today_start, now)
        week_avg = await avg_for_range(week_start, now)
        month_avg = await avg_for_range(month_start, now)
        year_avg = await avg_for_range(year_start, now)
        all_time_avg = await avg_for_range(datetime(2000, 1, 1, tzinfo=timezone.utc), now)

        all_readings = await self.repo.get_all_readings_ordered(user_id)
        last_reading = await self.repo.get_latest_reading(user_id)
        total_count = len(all_readings)

        highest = max(all_readings, key=lambda r: r.systolic, default=None) if all_readings else None
        lowest = min(all_readings, key=lambda r: r.systolic, default=None) if all_readings else None

        # Streak: consecutive days with readings up to today
        streak = 0
        if all_readings:
            check_date = now.date()
            reading_dates = {r.recorded_at.date() for r in all_readings}
            while check_date in reading_dates:
                streak += 1
                check_date -= timedelta(days=1)

        # Trend: compare recent 14 days slope
        trend = "stable"
        recent = [r for r in all_readings if r.recorded_at >= now - timedelta(days=14)]
        if len(recent) >= 4:
            first_half = recent[: len(recent) // 2]
            second_half = recent[len(recent) // 2 :]
            avg_first = sum(r.systolic for r in first_half) / len(first_half)
            avg_second = sum(r.systolic for r in second_half) / len(second_half)
            diff = avg_second - avg_first
            if diff < -3:
                trend = "improving"
            elif diff > 3:
                trend = "worsening"

        # Pulse average
        pulse_readings = [r.pulse for r in all_readings if r.pulse is not None]
        avg_pulse = round(sum(pulse_readings) / len(pulse_readings), 1) if pulse_readings else None

        # Status distribution
        status_dist: Dict[str, int] = {}
        for r in all_readings:
            status_dist[r.status] = status_dist.get(r.status, 0) + 1

        def make_avg_dict(d):
            if not d or d.get("avg_systolic") is None:
                return None
            return {
                "systolic": d["avg_systolic"],
                "diastolic": d["avg_diastolic"],
                "pulse": d.get("avg_pulse"),
            }

        return ReadingStats(
            today_avg=make_avg_dict(today_avg),
            week_avg=make_avg_dict(week_avg),
            month_avg=make_avg_dict(month_avg),
            year_avg=make_avg_dict(year_avg),
            all_time_avg=make_avg_dict(all_time_avg),
            highest=highest,
            lowest=lowest,
            avg_pulse=avg_pulse,
            total_count=total_count,
            streak=streak,
            trend=trend,
            last_reading=last_reading,
            status_distribution=status_dist,
        )

    async def get_calendar(self, user_id: int, year: int, month: int) -> CalendarResponse:
        readings = await self.repo.get_calendar_data(user_id, year, month)
        calendar: Dict[str, str] = {}
        for reading in readings:
            day_key = reading.recorded_at.date().isoformat()
            # Keep worst status for the day
            current = calendar.get(day_key)
            priority = ["normal", "hypotension", "elevated", "stage_1", "stage_2", "hypertensive_crisis"]
            if current is None or priority.index(reading.status) > priority.index(current):
                calendar[day_key] = reading.status
        return CalendarResponse(calendar=calendar)
