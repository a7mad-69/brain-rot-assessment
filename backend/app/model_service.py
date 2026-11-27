"""Loads the trained pipeline once and turns validated answers into real predictions."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from .config import (
    ARTIFACT_DIR, DISCLAIMER, FEATURE_COLUMNS, NUMERIC_NAMES, PLATFORMS, SEVERITY_KEYS, TIERS,
)
from .insights import build_habits, build_recommendations, build_summary
from .preprocessing import to_feature_frame
from .schemas import AssessmentInput, Driver, PredictionResponse


class ModelUnavailable(RuntimeError):
    pass


@dataclass
class ModelService:
    pipeline: object
    metrics: dict
    reference: dict

    @classmethod
    def load(cls, artifact_dir: Path | str | None = None) -> "ModelService":
        d = Path(artifact_dir or ARTIFACT_DIR)
        try:
            pipeline = joblib.load(d / "model.joblib")
            metrics = json.loads((d / "metrics.json").read_text())
            reference = json.loads((d / "reference_stats.json").read_text())
        except FileNotFoundError as exc:
            raise ModelUnavailable("Model artifacts not found. Run `python -m training.train` in backend/.") from exc
        except Exception as exc:  # corrupt file, sklearn version mismatch, ...
            raise ModelUnavailable(f"Could not load model ({exc}). Re-run `python -m training.train`.") from exc
        return cls(pipeline, metrics, reference)

    # -- core prediction -------------------------------------------------------------------
    def _proba(self, frame: pd.DataFrame) -> np.ndarray:
        """Probabilities as an (n, 4) array in canonical TIERS order."""
        raw = self.pipeline.predict_proba(frame[FEATURE_COLUMNS])
        classes = list(self.pipeline.classes_)
        return np.column_stack([raw[:, classes.index(t)] if t in classes else np.zeros(len(frame)) for t in TIERS])

    @staticmethod
    def _expected_severity(p: np.ndarray) -> np.ndarray:
        return p @ np.arange(len(TIERS))

    def _drivers(self, answers: dict, base_expected: float) -> list[Driver]:
        """Model-based what-if: swap one answer for the typical value and see how the
        expected severity (probability-weighted tier index) moves. Positive = that habit
        pushes the prediction towards a higher tier than a typical value would."""
        rows, keys = [], []
        for name in NUMERIC_NAMES:
            alt = dict(answers)
            alt[name] = self.reference["features"][name]["median"]
            rows.append(alt); keys.append(name)
        for platform in PLATFORMS:  # average over all platforms for the categorical feature
            alt = dict(answers); alt["primary_platform"] = platform
            rows.append(alt); keys.append("primary_platform")
        probs = self._expected_severity(self._proba(to_feature_frame(rows)))
        by_key: dict[str, list[float]] = {}
        for k, e in zip(keys, probs):
            by_key.setdefault(k, []).append(e)
        from .config import NUMERIC_BY_NAME
        out = []
        for k, vals in by_key.items():
            label = NUMERIC_BY_NAME[k].label if k in NUMERIC_BY_NAME else "Primary platform"
            out.append(Driver(key=k, label=label, impact=round(float(base_expected - np.mean(vals)), 4)))
        return out

    def predict(self, data: AssessmentInput) -> PredictionResponse:
        answers = data.model_dump()
        proba = self._proba(to_feature_frame([answers]))[0]
        level = int(np.argmax(proba))
        base_expected = float(self._expected_severity(proba[None, :])[0])

        drivers = self._drivers(answers, base_expected)
        raising = sorted([d for d in drivers if d.impact >= 0.03], key=lambda d: -d.impact)[:3]
        lowering = sorted([d for d in drivers if d.impact <= -0.03], key=lambda d: d.impact)[:2]

        habits = build_habits(answers, self.reference)
        warnings = []
        for name in NUMERIC_NAMES:
            r = self.reference["features"][name]
            if not r["observed_min"] <= answers[name] <= r["observed_max"]:
                warnings.append(
                    f"Your {name.replace('_', ' ')} is outside the range seen in the training data "
                    f"({r['observed_min']:g}-{r['observed_max']:g}), so the model is extrapolating for this answer.")

        return PredictionResponse(
            prediction={"label": TIERS[level], "severity": level, "severity_key": SEVERITY_KEYS[level]},
            probabilities=[
                {"label": t, "severity": i, "severity_key": SEVERITY_KEYS[i], "probability": round(float(p), 4)}
                for i, (t, p) in enumerate(zip(TIERS, proba))
            ],
            summary=build_summary(level, habits),
            habits=habits,
            drivers_raising=raising,
            drivers_lowering=lowering,
            recommendations=build_recommendations(answers, level, habits, raising),
            warnings=warnings,
            disclaimer=DISCLAIMER,
        )
