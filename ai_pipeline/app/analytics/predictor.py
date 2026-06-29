"""
BPVision — BP Predictor
==========================
Time-series forecasting for future blood pressure readings.

Strategy
--------
1. ≥ 30 readings  → Prophet (Facebook Prophet) for non-linear, seasonality-aware forecasting.
2. < 30 readings  → Linear regression fallback (scikit-learn).
3. < 5 readings   → Simple mean-extension (returns flat forecast with wide bands).

Output covers the next FORECAST_DAYS days (default 30).
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Optional

import numpy as np

from app.config import FORECAST_DAYS, MIN_READINGS_FOR_PROPHET

logger = logging.getLogger("bpvision.analytics.predictor")


class BPPredictor:
    """
    Predicts future blood pressure using Prophet or linear regression fallback.

    Usage
    -----
    >>> predictor = BPPredictor()
    >>> result = predictor.predict(readings)
    >>> result["systolic_pred"]   # list of floats
    """

    def __init__(self, forecast_days: int = FORECAST_DAYS) -> None:
        self.forecast_days = forecast_days

    def predict(self, readings: list[dict]) -> dict:
        """
        Forecast BP for the next N days.

        Parameters
        ----------
        readings : list[dict]
            Each dict must have: systolic (int), diastolic (int), timestamp (ISO str).

        Returns
        -------
        dict:
            dates           – list of ISO date strings (next N days)
            systolic_pred   – list of predicted SYS values
            diastolic_pred  – list of predicted DIA values
            lower_band      – list of lower confidence interval values (SYS)
            upper_band      – list of upper confidence interval values (SYS)
            confidence      – float 0-1 overall confidence
            method          – "prophet" | "linear_regression" | "mean_extension"
            readings_used   – int
        """
        if not readings or len(readings) < 2:
            return self._flat_forecast(readings)

        sorted_readings = sorted(readings, key=lambda r: r.get("timestamp", ""))

        n = len(sorted_readings)
        method: str

        if n >= MIN_READINGS_FOR_PROPHET:
            try:
                return self._prophet_forecast(sorted_readings)
            except Exception as exc:
                logger.warning("Prophet forecast failed: %s — falling back to linear.", exc)

        if n >= 5:
            return self._linear_forecast(sorted_readings)

        return self._flat_forecast(sorted_readings)

    # ── Prophet ─────────────────────────────────────────────────────────────

    def _prophet_forecast(self, readings: list[dict]) -> dict:
        """Use Facebook Prophet for seasonality-aware forecasting."""
        import pandas as pd  # type: ignore
        from prophet import Prophet  # type: ignore

        df_sys = pd.DataFrame({
            "ds": pd.to_datetime([r["timestamp"] for r in readings]),
            "y": [r["systolic"] for r in readings],
        })
        df_dia = pd.DataFrame({
            "ds": pd.to_datetime([r["timestamp"] for r in readings]),
            "y": [r["diastolic"] for r in readings],
        })

        m_sys = Prophet(
            interval_width=0.80,
            daily_seasonality=True,
            weekly_seasonality=True,
            yearly_seasonality=False,
            changepoint_prior_scale=0.05,
        )
        m_sys.fit(df_sys)

        m_dia = Prophet(
            interval_width=0.80,
            daily_seasonality=True,
            weekly_seasonality=True,
            yearly_seasonality=False,
            changepoint_prior_scale=0.05,
        )
        m_dia.fit(df_dia)

        future = m_sys.make_future_dataframe(periods=self.forecast_days, freq="D")
        future_pred_sys = m_sys.predict(future).tail(self.forecast_days)
        future_pred_dia = m_dia.predict(future).tail(self.forecast_days)

        dates = [d.strftime("%Y-%m-%d") for d in future_pred_sys["ds"]]
        sys_pred = [round(v, 1) for v in future_pred_sys["yhat"].tolist()]
        dia_pred = [round(v, 1) for v in future_pred_dia["yhat"].tolist()]
        lower = [round(v, 1) for v in future_pred_sys["yhat_lower"].tolist()]
        upper = [round(v, 1) for v in future_pred_sys["yhat_upper"].tolist()]

        logger.info("Prophet forecast complete (%d readings → %d days).", len(readings), self.forecast_days)

        return {
            "dates": dates,
            "systolic_pred": sys_pred,
            "diastolic_pred": dia_pred,
            "lower_band": lower,
            "upper_band": upper,
            "confidence": 0.80,
            "method": "prophet",
            "readings_used": len(readings),
        }

    # ── Linear Regression ───────────────────────────────────────────────────

    def _linear_forecast(self, readings: list[dict]) -> dict:
        """Simple linear regression forecast using scikit-learn."""
        from sklearn.linear_model import LinearRegression  # type: ignore

        timestamps = [datetime.fromisoformat(r["timestamp"]) for r in readings]
        t0 = timestamps[0]
        X = np.array([(t - t0).days for t in timestamps]).reshape(-1, 1)
        y_sys = np.array([r["systolic"] for r in readings], dtype=float)
        y_dia = np.array([r["diastolic"] for r in readings], dtype=float)

        reg_sys = LinearRegression().fit(X, y_sys)
        reg_dia = LinearRegression().fit(X, y_dia)

        last_day = (timestamps[-1] - t0).days
        future_days = np.arange(last_day + 1, last_day + 1 + self.forecast_days).reshape(-1, 1)

        sys_pred = reg_sys.predict(future_days).tolist()
        dia_pred = reg_dia.predict(future_days).tolist()

        # Residual std for confidence bands
        sys_residuals = y_sys - reg_sys.predict(X)
        sys_std = float(np.std(sys_residuals))

        start_date = timestamps[-1] + timedelta(days=1)
        dates = [(start_date + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(self.forecast_days)]

        logger.info("Linear regression forecast (%d readings → %d days).", len(readings), self.forecast_days)

        return {
            "dates": dates,
            "systolic_pred": [round(v, 1) for v in sys_pred],
            "diastolic_pred": [round(v, 1) for v in dia_pred],
            "lower_band": [round(v - 1.96 * sys_std, 1) for v in sys_pred],
            "upper_band": [round(v + 1.96 * sys_std, 1) for v in sys_pred],
            "confidence": 0.60,
            "method": "linear_regression",
            "readings_used": len(readings),
        }

    # ── Mean Extension (minimal data) ───────────────────────────────────────

    def _flat_forecast(self, readings: list[dict]) -> dict:
        """Return a flat forecast based on recent mean (very wide bands)."""
        if readings:
            avg_sys = sum(r["systolic"] for r in readings) / len(readings)
            avg_dia = sum(r["diastolic"] for r in readings) / len(readings)
            last_ts = datetime.fromisoformat(readings[-1].get("timestamp", datetime.now().isoformat()))
        else:
            avg_sys, avg_dia = 120.0, 80.0
            last_ts = datetime.now()

        start = last_ts + timedelta(days=1)
        dates = [(start + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(self.forecast_days)]

        sys_pred = [round(avg_sys, 1)] * self.forecast_days
        dia_pred = [round(avg_dia, 1)] * self.forecast_days
        band = 20.0  # Wide uncertainty

        logger.info("Flat/mean-extension forecast (insufficient data).")

        return {
            "dates": dates,
            "systolic_pred": sys_pred,
            "diastolic_pred": dia_pred,
            "lower_band": [round(v - band, 1) for v in sys_pred],
            "upper_band": [round(v + band, 1) for v in sys_pred],
            "confidence": 0.30,
            "method": "mean_extension",
            "readings_used": len(readings),
        }
