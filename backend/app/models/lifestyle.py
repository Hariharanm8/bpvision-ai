from datetime import datetime, timezone, date
from typing import Optional
from sqlalchemy import String, Integer, Float, DateTime, Text, ForeignKey, Boolean, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class LifestyleEntry(Base):
    __tablename__ = "lifestyle_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    entry_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)

    # Activity
    steps: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    exercise_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    exercise_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Diet
    sodium_mg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    calories: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    water_ml: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    alcohol_units: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    caffeine_mg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Lifestyle factors
    sleep_hours: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    stress_level: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # 1-10
    smoking: Mapped[bool] = mapped_column(Boolean, default=False)
    cigarettes_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Weight / vitals
    weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    user = relationship("User", back_populates="lifestyle_entries")
