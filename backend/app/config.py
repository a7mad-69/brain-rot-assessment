"""Single source of truth for features, bounds and target categories.

Everything else (schemas, preprocessing, training, insights) imports from here,
so training and inference can never disagree about column names or order.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT / "backend"
DATA_PATH = Path(os.getenv("DATA_PATH", ROOT / "data" / "short_form_brain_rot_cognitive_decay.csv"))
ARTIFACT_DIR = Path(os.getenv("ARTIFACT_DIR", BACKEND_DIR / "artifacts"))
FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", ROOT / "frontend" / "dist"))

RANDOM_STATE = 42
TARGET = "cognitive_decay_tier"

# Ordered from lowest to highest severity. Index == severity level.
TIERS: list[str] = [
    "Normal / Intact Focus",
    "Mild Attentional Strain",
    "Severe Focus Fragmentation",
    "Acute Brain Rot / Executive Burnout",
]
SEVERITY_KEYS = ["low", "mild", "severe", "critical"]  # -> green / yellow / orange / red in the UI

PLATFORMS: list[str] = ["TikTok", "Instagram Reels", "YouTube Shorts", "Snapchat Spotlight"]


@dataclass(frozen=True)
class NumericFeature:
    name: str
    label: str
    unit: str
    min: float  # hard validation bounds (what the API accepts)
    max: float


NUMERIC_FEATURES: list[NumericFeature] = [
    NumericFeature("age", "Age", "years", 16, 65),
    NumericFeature("daily_short_form_hours", "Daily short-form video", "h/day", 0, 16),
    NumericFeature("total_screen_time_hours", "Total daily screen time", "h/day", 0.5, 20),
    NumericFeature("scroll_sessions_day", "Scroll sessions per day", "sessions", 0, 60),
    NumericFeature("avg_clip_duration_sec", "Typical clip length", "sec", 1, 60),
    NumericFeature("swipes_per_minute", "Swipe speed", "swipes/min", 0.5, 40),
    NumericFeature("bedtime_scroll_min", "Scrolling in bed", "min", 0, 240),
    NumericFeature("total_sleep_hours", "Sleep", "h/night", 2, 14),
    NumericFeature("multitasking_score", "Multitasking while watching", "1-10", 1, 10),
]
NUMERIC_NAMES = [f.name for f in NUMERIC_FEATURES]
NUMERIC_BY_NAME = {f.name: f for f in NUMERIC_FEATURES}
CATEGORICAL_NAMES = ["primary_platform"]
FEATURE_COLUMNS: list[str] = NUMERIC_NAMES + CATEGORICAL_NAMES  # canonical column order

# Columns deliberately NOT used, with the reason shown in the README / model-info endpoint.
EXCLUDED_FEATURES: dict[str, str] = {
    "participant_id": "Identifier with no predictive meaning.",
    "gender": "Added no measurable accuracy (CV 0.8788 vs 0.8780 without it) and is an unnecessary sensitive input.",
    "sustained_attention_span_sec": "Cognitive test outcome: users cannot self-report it, and it defines the target (leakage).",
    "working_memory_score": "Cognitive test outcome: users cannot self-report it, and it defines the target (leakage).",
    "task_switch_latency_sec": "Cognitive test outcome: users cannot self-report it, and it defines the target (leakage).",
    "attention_retention_pct": "Cognitive test outcome: users cannot self-report it, and it defines the target (leakage).",
    "brain_fog_score": "Symptom score that is part of the outcome measurement (leakage).",
    "dopamine_burnout_index": "Derived composite index that is part of the outcome measurement (leakage).",
}
LEAKY_COLUMNS = [
    "sustained_attention_span_sec", "working_memory_score", "task_switch_latency_sec",
    "attention_retention_pct", "brain_fog_score", "dopamine_burnout_index",
]

# Direction in which a higher value is associated with a higher tier in the dataset
# (Spearman correlation with tier: hours +0.78, sessions +0.73, bedtime +0.73, screen +0.71,
#  multitasking +0.63, swipes +0.35, clip length -0.35, sleep -0.53).
HIGHER_IS_WORSE = {
    "daily_short_form_hours": True, "total_screen_time_hours": True, "scroll_sessions_day": True,
    "bedtime_scroll_min": True, "multitasking_score": True, "swipes_per_minute": True,
    "total_sleep_hours": False, "avg_clip_duration_sec": False,
}

DISCLAIMER = (
    "This is an educational machine-learning prediction based on a survey-style dataset. "
    "It is not a medical diagnosis, does not measure your actual cognitive health, and should not "
    "replace advice from a qualified professional."
)
