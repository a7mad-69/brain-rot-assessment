import numpy as np
import pandas as pd
import pytest

from app.config import DATA_PATH, FEATURE_COLUMNS, LEAKY_COLUMNS, NUMERIC_BY_NAME, TIERS
from app.preprocessing import build_pipeline, clean_training_frame, to_feature_frame
from app.schemas import AssessmentInput
from tests.conftest import HEAVY, LIGHT


def test_feature_set_has_no_leaky_or_identifier_columns():
    assert not set(FEATURE_COLUMNS) & set(LEAKY_COLUMNS)
    assert "participant_id" not in FEATURE_COLUMNS and "gender" not in FEATURE_COLUMNS


def test_saved_metrics_report_the_same_feature_set(service):
    assert service.metrics["features"] == FEATURE_COLUMNS
    assert not set(service.metrics["features"]) & set(LEAKY_COLUMNS)


def test_clean_training_frame_removes_duplicates_and_implausible_values():
    df = pd.read_csv(DATA_PATH).head(20)
    df = pd.concat([df, df.iloc[[0]]], ignore_index=True)
    df.loc[1, "age"] = 150  # the notebook's injected outlier
    out = clean_training_frame(df)
    assert len(out) == 20
    assert np.isnan(out.loc[1, "age"])


def test_pipeline_imputes_and_ignores_unknown_platform():
    df = clean_training_frame(pd.read_csv(DATA_PATH).head(400))
    pipe = build_pipeline(n_estimators=10).fit(df[FEATURE_COLUMNS], df["cognitive_decay_tier"])
    row = to_feature_frame([{**LIGHT, "primary_platform": "Mastodon Shorts", "age": None}])
    proba = pipe.predict_proba(row)
    assert proba.shape == (1, len(pipe.classes_)) and np.isclose(proba.sum(), 1)


def test_service_probabilities_are_ordered_and_sum_to_one(service):
    res = service.predict(AssessmentInput(**LIGHT))
    assert [p.label for p in res.probabilities] == TIERS
    assert sum(p.probability for p in res.probabilities) == pytest.approx(1, abs=1e-3)
    assert res.prediction.label == max(res.probabilities, key=lambda p: p.probability).label


def test_service_matches_direct_pipeline_call(service):
    """Inference must go through exactly the saved pipeline (same preprocessing as training)."""
    direct = service.pipeline.predict_proba(to_feature_frame([HEAVY]))[0]
    res = service.predict(AssessmentInput(**HEAVY))
    by_label = {p.label: p.probability for p in res.probabilities}
    for cls, p in zip(service.pipeline.classes_, direct):
        assert by_label[cls] == pytest.approx(p, abs=1e-3)


def test_heavy_profile_scores_higher_than_light_profile(service):
    light, heavy = service.predict(AssessmentInput(**LIGHT)), service.predict(AssessmentInput(**HEAVY))
    assert heavy.prediction.severity > light.prediction.severity
    assert light.prediction.severity <= 1 and heavy.prediction.severity >= 2


def test_insights_are_personalised(service):
    res = service.predict(AssessmentInput(**HEAVY))
    assert any(h.status == "attention" for h in res.habits)
    assert res.recommendations and any("bed" in r.title.lower() or "sleep" in r.title.lower() for r in res.recommendations)
    assert res.drivers_raising


def test_out_of_training_range_adds_warning(service):
    res = service.predict(AssessmentInput(**{**LIGHT, "age": 62}))
    assert any("age" in w for w in res.warnings)


def test_reported_metrics_are_real(service):
    t = service.metrics["test"]
    assert 0.6 < t["accuracy"] <= 1 and t["accuracy"] > t["majority_class_baseline"]
    assert sum(sum(r) for r in service.metrics["confusion_matrix"]["matrix"]) == service.metrics["n_test"]


def test_bounds_cover_dataset_range():
    df = pd.read_csv(DATA_PATH)
    for name, spec in NUMERIC_BY_NAME.items():
        assert spec.min <= df[name].min() and df[name].max() <= spec.max, name
