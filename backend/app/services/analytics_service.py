from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.reading_repository import ReadingRepository
from app.repositories.lifestyle_repository import LifestyleRepository
from app.schemas.analytics import (
    TrendsResponse,
    TimeSeriesPoint,
    MovingAverageResponse,
    PredictionsResponse,
    PredictionPoint,
    DistributionResponse,
    DistributionBucket,
    ScatterResponse,
    ScatterPoint,
    CorrelationsResponse,
    CorrelationItem,
    HeatmapResponse,
    HeatmapCell,
)


class AnalyticsService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.reading_repo = ReadingRepository(db)
        self.lifestyle_repo = LifestyleRepository(db)

    async def get_trends(self, user_id: int, period: str = "30d") -> TrendsResponse:
        days = {"7d": 7, "30d": 30, "90d": 90, "6m": 180, "1y": 365}.get(period, 30)
        date_from = datetime.now(timezone.utc) - timedelta(days=days)
        readings = await self.reading_repo.get_readings_in_range(
            user_id, date_from, datetime.now(timezone.utc)
        )
        data = [
            TimeSeriesPoint(
                date=r.recorded_at.date().isoformat(),
                systolic=r.systolic,
                diastolic=r.diastolic,
                pulse=r.pulse,
            )
            for r in readings
        ]
        return TrendsResponse(data=data, period=period)

    async def get_moving_average(self, user_id: int, window: int = 7) -> MovingAverageResponse:
        date_from = datetime.now(timezone.utc) - timedelta(days=180)
        readings = await self.reading_repo.get_readings_in_range(
            user_id, date_from, datetime.now(timezone.utc)
        )
        if not readings:
            return MovingAverageResponse(window_days=window, data=[])

        # Group by date
        from collections import defaultdict
        daily: Dict[str, List] = defaultdict(list)
        for r in readings:
            day = r.recorded_at.date().isoformat()
            daily[day].append(r)

        sorted_days = sorted(daily.keys())
        # Compute daily averages first
        day_avgs = []
        for day in sorted_days:
            rs = daily[day]
            day_avgs.append({
                "date": day,
                "systolic": sum(r.systolic for r in rs) / len(rs),
                "diastolic": sum(r.diastolic for r in rs) / len(rs),
                "pulse": sum(r.pulse for r in rs if r.pulse) / max(1, len([r for r in rs if r.pulse])),
            })

        # Moving average
        result = []
        for i in range(len(day_avgs)):
            start_idx = max(0, i - window + 1)
            window_data = day_avgs[start_idx: i + 1]
            sys_avg = sum(d["systolic"] for d in window_data) / len(window_data)
            dia_avg = sum(d["diastolic"] for d in window_data) / len(window_data)
            pulse_vals = [d["pulse"] for d in window_data if d["pulse"]]
            pulse_avg = sum(pulse_vals) / len(pulse_vals) if pulse_vals else None
            result.append(
                TimeSeriesPoint(
                    date=day_avgs[i]["date"],
                    systolic=round(sys_avg, 1),
                    diastolic=round(dia_avg, 1),
                    pulse=round(pulse_avg, 1) if pulse_avg else None,
                )
            )
        return MovingAverageResponse(window_days=window, data=result)

    async def get_predictions(self, user_id: int) -> PredictionsResponse:
        """Linear regression based 30-day forecast."""
        date_from = datetime.now(timezone.utc) - timedelta(days=90)
        readings = await self.reading_repo.get_readings_in_range(
            user_id, date_from, datetime.now(timezone.utc)
        )
        if len(readings) < 7:
            return PredictionsResponse(predictions=[])

        try:
            import numpy as np
            from sklearn.linear_model import LinearRegression

            base_date = readings[0].recorded_at.date()
            X = np.array([(r.recorded_at.date() - base_date).days for r in readings]).reshape(-1, 1)
            y_sys = np.array([r.systolic for r in readings])
            y_dia = np.array([r.diastolic for r in readings])

            sys_std = float(np.std(y_sys))
            dia_std = float(np.std(y_dia))

            reg_sys = LinearRegression().fit(X, y_sys)
            reg_dia = LinearRegression().fit(X, y_dia)

            r2_sys = float(reg_sys.score(X, y_sys))

            last_day = int(X[-1][0])
            predictions = []
            today = datetime.now(timezone.utc).date()
            for i in range(1, 31):
                future_day = last_day + i
                pred_sys = float(reg_sys.predict([[future_day]])[0])
                pred_dia = float(reg_dia.predict([[future_day]])[0])
                future_date = today + timedelta(days=i)
                predictions.append(
                    PredictionPoint(
                        date=future_date.isoformat(),
                        systolic_pred=round(pred_sys, 1),
                        diastolic_pred=round(pred_dia, 1),
                        systolic_lower=round(pred_sys - 1.96 * sys_std, 1),
                        systolic_upper=round(pred_sys + 1.96 * sys_std, 1),
                        diastolic_lower=round(pred_dia - 1.96 * dia_std, 1),
                        diastolic_upper=round(pred_dia + 1.96 * dia_std, 1),
                    )
                )
            return PredictionsResponse(predictions=predictions, model_r2=round(r2_sys, 3))
        except Exception:
            return PredictionsResponse(predictions=[])

    async def get_distribution(self, user_id: int) -> DistributionResponse:
        readings = await self.reading_repo.get_all_readings_ordered(user_id)
        if not readings:
            return DistributionResponse(systolic=[], diastolic=[], status=[])

        def make_buckets(values, ranges, labels):
            total = len(values)
            buckets = []
            for i, (lo, hi) in enumerate(ranges):
                count = sum(1 for v in values if lo <= v < hi)
                buckets.append(
                    DistributionBucket(
                        label=labels[i],
                        count=count,
                        percentage=round(count / total * 100, 1) if total else 0,
                    )
                )
            return buckets

        sys_values = [r.systolic for r in readings]
        dia_values = [r.diastolic for r in readings]

        sys_buckets = make_buckets(
            sys_values,
            [(0, 90), (90, 120), (120, 130), (130, 140), (140, 160), (160, 180), (180, 999)],
            ["<90", "90-119", "120-129", "130-139", "140-159", "160-179", "≥180"],
        )
        dia_buckets = make_buckets(
            dia_values,
            [(0, 60), (60, 80), (80, 90), (90, 100), (100, 110), (110, 120), (120, 999)],
            ["<60", "60-79", "80-89", "90-99", "100-109", "110-119", "≥120"],
        )

        total = len(readings)
        status_map: Dict[str, int] = {}
        for r in readings:
            status_map[r.status] = status_map.get(r.status, 0) + 1

        status_buckets = [
            DistributionBucket(
                label=k,
                count=v,
                percentage=round(v / total * 100, 1),
            )
            for k, v in status_map.items()
        ]

        return DistributionResponse(
            systolic=sys_buckets,
            diastolic=dia_buckets,
            status=status_buckets,
        )

    async def get_scatter(self, user_id: int) -> ScatterResponse:
        readings = await self.reading_repo.get_all_readings_ordered(user_id)
        return ScatterResponse(
            data=[
                ScatterPoint(
                    systolic=r.systolic,
                    diastolic=r.diastolic,
                    status=r.status,
                    recorded_at=r.recorded_at.isoformat(),
                )
                for r in readings
            ]
        )

    async def get_correlations(self, user_id: int) -> CorrelationsResponse:
        """Compute Pearson correlation between lifestyle factors and BP."""
        date_from = datetime.now(timezone.utc).date() - timedelta(days=90)
        date_to = datetime.now(timezone.utc).date()
        lifestyle = await self.lifestyle_repo.get_entries_in_range(user_id, date_from, date_to)
        if len(lifestyle) < 5:
            return CorrelationsResponse(correlations=[])

        try:
            from scipy.stats import pearsonr
            import numpy as np

            # Align readings to lifestyle dates
            factors = {
                "sleep_hours": [],
                "stress_level": [],
                "exercise_minutes": [],
                "sodium_mg": [],
                "alcohol_units": [],
            }
            sys_vals, dia_vals = [], []

            for entry in lifestyle:
                readings_day = await self.reading_repo.get_readings_for_date(user_id, entry.entry_date)
                if not readings_day:
                    continue
                avg_sys = sum(r.systolic for r in readings_day) / len(readings_day)
                avg_dia = sum(r.diastolic for r in readings_day) / len(readings_day)
                sys_vals.append(avg_sys)
                dia_vals.append(avg_dia)
                factors["sleep_hours"].append(entry.sleep_hours or 7.0)
                factors["stress_level"].append(entry.stress_level or 5)
                factors["exercise_minutes"].append(entry.exercise_minutes or 0)
                factors["sodium_mg"].append(entry.sodium_mg or 2000)
                factors["alcohol_units"].append(entry.alcohol_units or 0)

            if len(sys_vals) < 5:
                return CorrelationsResponse(correlations=[])

            correlations = []
            for factor, values in factors.items():
                if len(values) < 5:
                    continue
                try:
                    r_sys, p_sys = pearsonr(values, sys_vals)
                    r_dia, _ = pearsonr(values, dia_vals)
                    sig = "significant" if p_sys < 0.05 else "not significant"
                    correlations.append(
                        CorrelationItem(
                            factor=factor,
                            correlation_systolic=round(float(r_sys), 3),
                            correlation_diastolic=round(float(r_dia), 3),
                            p_value=round(float(p_sys), 4),
                            significance=sig,
                        )
                    )
                except Exception:
                    pass

            return CorrelationsResponse(correlations=correlations)
        except Exception:
            return CorrelationsResponse(correlations=[])

    async def get_heatmap(self, user_id: int) -> HeatmapResponse:
        date_from = datetime.now(timezone.utc) - timedelta(days=90)
        readings = await self.reading_repo.get_readings_in_range(
            user_id, date_from, datetime.now(timezone.utc)
        )
        # Build grid: day_of_week x hour
        grid: Dict[tuple, List] = {}
        for r in readings:
            key = (r.recorded_at.weekday(), r.recorded_at.hour)
            grid.setdefault(key, []).append(r)

        cells = []
        for day in range(7):
            for hour in range(0, 24):
                rs = grid.get((day, hour), [])
                if rs:
                    avg_sys = sum(x.systolic for x in rs) / len(rs)
                    avg_dia = sum(x.diastolic for x in rs) / len(rs)
                else:
                    avg_sys = avg_dia = None
                cells.append(
                    HeatmapCell(
                        day_of_week=day,
                        hour=hour,
                        avg_systolic=round(avg_sys, 1) if avg_sys else None,
                        avg_diastolic=round(avg_dia, 1) if avg_dia else None,
                        count=len(rs),
                    )
                )
        return HeatmapResponse(cells=cells)
