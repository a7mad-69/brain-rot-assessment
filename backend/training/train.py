"""Train, evaluate and export the Random Forest pipeline.

Usage (from the backend/ folder):
    python -m training.train
Outputs to backend/artifacts/: model.joblib, metrics.json, reference_stats.json
"""
from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, balanced_accuracy_score, confusion_matrix, f1_score, precision_recall_fscore_support,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split

from app.config import (
    ARTIFACT_DIR, DATA_PATH, EXCLUDED_FEATURES, FEATURE_COLUMNS, LEAKY_COLUMNS, NUMERIC_NAMES,
    PLATFORMS, RANDOM_STATE, TARGET, TIERS,
)
from app.preprocessing import build_pipeline, clean_training_frame


def _reference_stats(clean: pd.DataFrame) -> dict:
    """Descriptive dataset statistics used only for *comparison* on the results page."""
    grid = list(range(0, 101, 2))
    stats = {}
    for name in NUMERIC_NAMES:
        s = clean[name].dropna()
        stats[name] = {
            "percentile_grid": grid,
            "percentile_values": [float(v) for v in np.percentile(s, grid)],
            "median": float(s.median()), "mean": float(s.mean()),
            "p25": float(s.quantile(.25)), "p75": float(s.quantile(.75)),
            "observed_min": float(s.min()), "observed_max": float(s.max()),
            "normal_tier_mean": float(clean.loc[clean[TARGET] == TIERS[0], name].mean()),
            "by_tier_mean": {t: float(clean.loc[clean[TARGET] == t, name].mean()) for t in TIERS},
        }
    return {
        "n_records": int(len(clean)),
        "features": stats,
        "tier_distribution": {t: int((clean[TARGET] == t).sum()) for t in TIERS},
        "platform_distribution": {p: int((clean["primary_platform"] == p).sum()) for p in PLATFORMS},
    }


def _aggregate_importances(pipe) -> dict:
    names = pipe.named_steps["preprocess"].get_feature_names_out()
    imp = pipe.named_steps["model"].feature_importances_
    agg: dict[str, float] = {}
    for n, v in zip(names, imp):
        key = "primary_platform" if n.startswith("primary_platform_") else n
        agg[key] = agg.get(key, 0.0) + float(v)
    return dict(sorted(agg.items(), key=lambda kv: -kv[1]))


def train(data_path: Path = DATA_PATH, out_dir: Path = ARTIFACT_DIR, n_estimators: int = 300,
          tune: bool = True, verbose: bool = True) -> dict:
    log = print if verbose else (lambda *a, **k: None)
    t0 = time.time()
    raw = pd.read_csv(data_path)
    df = clean_training_frame(raw)
    log(f"Loaded {len(raw)} rows -> {len(df)} after cleaning")

    X, y = df[FEATURE_COLUMNS], df[TARGET]
    assert not set(LEAKY_COLUMNS) & set(X.columns), "Leaky column in feature set"
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=RANDOM_STATE)  # same split settings as the notebook

    # Hyper-parameters are chosen by cross-validation on the TRAINING split only.
    best_params: dict = {}
    if tune:
        cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=RANDOM_STATE)
        grid = GridSearchCV(
            build_pipeline(n_estimators=150), cv=cv, scoring="f1_macro", n_jobs=1,
            param_grid={"model__min_samples_leaf": [1, 3], "model__max_features": ["sqrt", 0.5]})
        grid.fit(X_train, y_train)
        best_params = {k.split("__", 1)[1]: v for k, v in grid.best_params_.items()}
        log(f"Best CV params: {best_params} (macro-F1 {grid.best_score_:.4f})")

    pipe = build_pipeline(n_estimators=n_estimators, **best_params)
    pipe.fit(X_train, y_train)

    # One-time evaluation on the untouched test split.
    pred = pipe.predict(X_test)
    p, r, f, s = precision_recall_fscore_support(y_test, pred, labels=TIERS, zero_division=0)
    cm = confusion_matrix(y_test, pred, labels=TIERS)
    wp, wr, wf, _ = precision_recall_fscore_support(y_test, pred, average="weighted", zero_division=0)

    # Transparency: what happens if the leaky cognitive-test columns are included?
    Xl = pd.get_dummies(df[NUMERIC_NAMES + ["primary_platform"] + LEAKY_COLUMNS], dtype=int)
    Xl_tr, Xl_te, yl_tr, yl_te = train_test_split(Xl, y, test_size=0.2, stratify=y, random_state=RANDOM_STATE)
    leaky = RandomForestClassifier(n_estimators=100, random_state=RANDOM_STATE, class_weight="balanced_subsample",
                                   n_jobs=-1).fit(Xl_tr, yl_tr)
    leaky_acc = float(accuracy_score(yl_te, leaky.predict(Xl_te)))

    rf = pipe.named_steps["model"]
    metrics = {
        "model": "RandomForestClassifier",
        "sklearn_version": sklearn.__version__,
        "features": FEATURE_COLUMNS,
        "excluded_features": EXCLUDED_FEATURES,
        "hyperparameters": {
            "n_estimators": int(rf.n_estimators), "min_samples_leaf": rf.min_samples_leaf,
            "max_features": rf.max_features, "class_weight": rf.class_weight, "random_state": rf.random_state,
        },
        "n_train": int(len(X_train)), "n_test": int(len(X_test)),
        "test": {
            "accuracy": float(accuracy_score(y_test, pred)),
            "balanced_accuracy": float(balanced_accuracy_score(y_test, pred)),
            "macro_f1": float(f1_score(y_test, pred, average="macro")),
            "weighted_precision": float(wp), "weighted_recall": float(wr), "weighted_f1": float(wf),
            "majority_class_baseline": float((y_test == y_train.mode()[0]).mean()),
        },
        "per_class": [
            {"label": t, "precision": float(p[i]), "recall": float(r[i]), "f1": float(f[i]), "support": int(s[i])}
            for i, t in enumerate(TIERS)
        ],
        "confusion_matrix": {"labels": TIERS, "matrix": cm.tolist()},
        "feature_importance": _aggregate_importances(pipe),
        "leakage_check": {
            "accuracy_with_cognitive_test_columns": leaky_acc,
            "note": "Including the cognitive-test columns lets a model reproduce the label almost perfectly, "
                    "which shows they define the target. They are excluded from the deployed model.",
        },
        "trained_at_unix": int(time.time()),
    }

    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipe, out_dir / "model.joblib", compress=3)
    (out_dir / "metrics.json").write_text(json.dumps(metrics, indent=2))
    (out_dir / "reference_stats.json").write_text(json.dumps(_reference_stats(df), indent=2))
    log(f"Test accuracy {metrics['test']['accuracy']:.4f} | macro-F1 {metrics['test']['macro_f1']:.4f} "
        f"| leaky-model accuracy {leaky_acc:.4f} | {time.time() - t0:.0f}s")
    log(f"Artifacts written to {out_dir}")
    return metrics


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path, default=DATA_PATH)
    ap.add_argument("--out", type=Path, default=ARTIFACT_DIR)
    ap.add_argument("--trees", type=int, default=300)
    ap.add_argument("--no-tune", action="store_true", help="skip the small CV hyper-parameter search")
    a = ap.parse_args()
    train(a.data, a.out, a.trees, tune=not a.no_tune)
