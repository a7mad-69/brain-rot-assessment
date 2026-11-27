"""One preprocessing pipeline, used identically for training and inference.

The ColumnTransformer lives *inside* the sklearn Pipeline that is saved with joblib, so a
user's answers go through exactly the transformations that were fitted on the training split
(imputer statistics and one-hot categories are learned from training data only - no leakage).
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from .config import (
    CATEGORICAL_NAMES, FEATURE_COLUMNS, NUMERIC_BY_NAME, NUMERIC_NAMES, PLATFORMS, RANDOM_STATE, TARGET,
)


def clean_training_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Row-level cleaning mirroring the notebook (dedupe, implausible ages) without fitting anything.

    Statistics-based imputation is NOT done here: it happens inside the Pipeline so that the
    medians/modes are learned from the training split only.
    """
    out = df.drop_duplicates(subset=[c for c in df.columns if c != "participant_id"]).copy()
    out = out.dropna(subset=[TARGET])
    for name in NUMERIC_NAMES:
        spec = NUMERIC_BY_NAME[name]
        out[name] = pd.to_numeric(out[name], errors="coerce")
        out.loc[(out[name] < spec.min) | (out[name] > spec.max), name] = np.nan  # e.g. the notebook's age=150
    out.loc[~out["primary_platform"].isin(PLATFORMS), "primary_platform"] = np.nan
    return out.reset_index(drop=True)


def to_feature_frame(records: list[dict]) -> pd.DataFrame:
    """Turn raw answer dicts into a frame with the canonical column order."""
    return pd.DataFrame.from_records(records).reindex(columns=FEATURE_COLUMNS)


def build_pipeline(**rf_params) -> Pipeline:
    params = dict(n_estimators=300, random_state=RANDOM_STATE, class_weight="balanced_subsample", n_jobs=-1)
    params.update(rf_params)
    preprocess = ColumnTransformer(
        transformers=[
            ("numeric", SimpleImputer(strategy="median"), NUMERIC_NAMES),
            (
                "categorical",
                Pipeline([
                    ("impute", SimpleImputer(strategy="most_frequent")),
                    ("onehot", OneHotEncoder(categories=[PLATFORMS], handle_unknown="ignore", sparse_output=False)),
                ]),
                CATEGORICAL_NAMES,
            ),
        ],
        verbose_feature_names_out=False,
    )
    return Pipeline([("preprocess", preprocess), ("model", RandomForestClassifier(**params))])
