"""Personalised habit comparison, summary and recommendations.

These are transparent rules over the user's own answers and descriptive dataset statistics.
They are NOT model outputs, and are phrased as suggestions rather than clinical advice.
"""
from __future__ import annotations

import numpy as np

from .config import HIGHER_IS_WORSE, NUMERIC_BY_NAME, TIERS

COMPARED = [
    "daily_short_form_hours", "total_screen_time_hours", "scroll_sessions_day", "bedtime_scroll_min",
    "total_sleep_hours", "multitasking_score", "swipes_per_minute", "avg_clip_duration_sec",
]


def percentile_of(value: float, ref: dict) -> float:
    return float(np.interp(value, ref["percentile_values"], ref["percentile_grid"]))


def _status(key: str, value: float, pct: float, age: int) -> str:
    if key == "avg_clip_duration_sec":
        return "info"
    worse_pct = pct if HIGHER_IS_WORSE[key] else 100 - pct
    status = "attention" if worse_pct >= 75 else "watch" if worse_pct >= 60 else "ok"
    if key == "total_sleep_hours":  # absolute sleep guidance on top of the relative position
        floor = 8 if age < 18 else 7
        if value < floor - 1:
            status = "attention"
        elif value < floor and status == "ok":
            status = "watch"
    return status


def build_habits(answers: dict, reference: dict) -> list[dict]:
    out = []
    for key in COMPARED:
        ref = reference["features"][key]
        spec = NUMERIC_BY_NAME[key]
        pct = percentile_of(answers[key], ref)
        out.append({
            "key": key, "label": spec.label, "unit": spec.unit, "value": float(answers[key]),
            "dataset_median": ref["median"], "normal_tier_mean": ref["normal_tier_mean"],
            "percentile": round(pct, 1), "status": _status(key, answers[key], pct, answers["age"]),
        })
    return out


def build_summary(level: int, habits: list[dict]) -> str:
    flagged = [h for h in habits if h["status"] == "attention"]
    head = (f"Your answers place you closest to the \u201c{TIERS[level]}\u201d group in the dataset. ")
    if flagged:
        names = ", ".join(h["label"].lower() for h in flagged[:3])
        return head + f"The habits that stand out most compared with other people are: {names}."
    return head + "None of your habits sit in the highest quarter of the dataset, which is a good sign."


def _pct_phrase(h: dict) -> str:
    p = h["percentile"]
    return f"higher than about {round(p)}% of people in the dataset" if p >= 50 else \
        f"lower than about {round(100 - p)}% of people in the dataset"


def build_recommendations(answers: dict, level: int, habits: list[dict], raising: list) -> list[dict]:
    by = {h["key"]: h for h in habits}
    raising_keys = {d.key for d in raising}
    recs: list[dict] = []

    def add(rid, key, title, body):
        h = by[key]
        if h["status"] in ("attention", "watch"):
            prio = "high" if h["status"] == "attention" or key in raising_keys else "medium"
            recs.append({"id": rid, "title": title, "body": body, "priority": prio})

    b = answers["bedtime_scroll_min"]
    add("bedtime", "bedtime_scroll_min", "Protect the last hour before sleep",
        f"You scroll about {b} minutes in bed ({_pct_phrase(by['bedtime_scroll_min'])}). Try charging your phone "
        f"across the room and cutting this by 15 minutes each week.")
    s = answers["total_sleep_hours"]
    add("sleep", "total_sleep_hours", "Give sleep more room",
        f"You report about {s:g} hours of sleep. Adults are generally advised to aim for 7 or more, and "
        f"teenagers for 8 or more. A fixed wake-up time is the easiest lever.")
    d = answers["daily_short_form_hours"]
    add("hours", "daily_short_form_hours", "Set a daily short-form budget",
        f"You watch about {d:g} hours of short-form video a day ({_pct_phrase(by['daily_short_form_hours'])}). "
        f"Try an app timer set roughly 30 minutes below your current level and adjust weekly.")
    n = answers["scroll_sessions_day"]
    add("sessions", "scroll_sessions_day", "Break the habit loop",
        f"You open short-form feeds about {n} times a day. Removing the app from your home screen or "
        f"turning off its notifications reduces automatic check-ins.")
    add("multitask", "multitasking_score", "Watch one thing at a time",
        f"You rated multitasking while watching at {answers['multitasking_score']:g}/10. Pairing videos with "
        f"other tasks trains attention to split. Try single-task blocks of 25 minutes.")
    add("screen", "total_screen_time_hours", "Schedule screen-free pockets",
        f"Your total screen time is about {answers['total_screen_time_hours']:g} hours a day. Meals, walks "
        f"and the first 30 minutes after waking are easy places to start.")
    add("swipes", "swipes_per_minute", "Slow the swipe",
        f"You swipe about {answers['swipes_per_minute']:g} times a minute. Pick videos deliberately, or "
        f"switch to longer content to practise staying with one thing.")

    recs.sort(key=lambda r: 0 if r["priority"] == "high" else 1)
    recs = recs[:5]
    if level == 0 and not recs:
        recs.append({"id": "maintain", "title": "Keep your current balance",
                     "body": "Your habits look balanced relative to the dataset. Keep protecting your sleep "
                             "and keep an eye on bedtime scrolling.", "priority": "general"})
    if level >= 2:
        recs.append({"id": "support", "title": "Talk to someone if focus is a daily struggle",
                     "body": "This tool cannot assess your health. If concentration, memory or mood problems "
                             "are affecting daily life, consider speaking with a doctor or counsellor.",
                     "priority": "general"})
    return recs
