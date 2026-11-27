"""Request/response models. Validation happens here, before anything reaches the model."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .config import NUMERIC_BY_NAME as N

Platform = Literal["TikTok", "Instagram Reels", "YouTube Shorts", "Snapchat Spotlight"]


def _f(name: str):  # float fields: also reject NaN / Infinity
    return Field(ge=N[name].min, le=N[name].max, allow_inf_nan=False)


def _i(name: str):  # integer fields (allow_inf_nan is not valid for int)
    return Field(ge=N[name].min, le=N[name].max)


class AssessmentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    age: int = _i("age")
    primary_platform: Platform
    daily_short_form_hours: float = _f("daily_short_form_hours")
    total_screen_time_hours: float = _f("total_screen_time_hours")
    scroll_sessions_day: int = _i("scroll_sessions_day")
    avg_clip_duration_sec: float = _f("avg_clip_duration_sec")
    swipes_per_minute: float = _f("swipes_per_minute")
    bedtime_scroll_min: int = _i("bedtime_scroll_min")
    total_sleep_hours: float = _f("total_sleep_hours")
    multitasking_score: float = _f("multitasking_score")

    @model_validator(mode="after")
    def _consistency(self):
        if self.daily_short_form_hours > self.total_screen_time_hours:
            raise ValueError("daily_short_form_hours cannot exceed total_screen_time_hours")
        if self.total_sleep_hours + self.total_screen_time_hours > 24:
            raise ValueError("sleep plus screen time cannot exceed 24 hours")
        return self


class Prediction(BaseModel):
    label: str
    severity: int
    severity_key: str


class ProbabilityItem(BaseModel):
    label: str
    severity: int
    severity_key: str
    probability: float


class HabitComparison(BaseModel):
    key: str
    label: str
    unit: str
    value: float
    dataset_median: float
    normal_tier_mean: float
    percentile: float
    status: Literal["attention", "watch", "ok", "info"]


class Driver(BaseModel):
    key: str
    label: str
    impact: float


class Recommendation(BaseModel):
    id: str
    title: str
    body: str
    priority: Literal["high", "medium", "general"]


class PredictionResponse(BaseModel):
    prediction: Prediction
    probabilities: list[ProbabilityItem]
    summary: str
    habits: list[HabitComparison]
    drivers_raising: list[Driver]
    drivers_lowering: list[Driver]
    recommendations: list[Recommendation]
    warnings: list[str]
    disclaimer: str
