import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.model_service import ModelService
from training.train import train


@pytest.fixture(scope="session")
def artifact_dir(tmp_path_factory):
    d = tmp_path_factory.mktemp("artifacts")
    train(out_dir=d, n_estimators=60, tune=False, verbose=False)  # small, fast, real training run
    return d


@pytest.fixture(scope="session")
def service(artifact_dir):
    return ModelService.load(artifact_dir)


@pytest.fixture()
def client(artifact_dir):
    with TestClient(create_app(artifact_dir, frontend_dist=artifact_dir / "none")) as c:
        yield c


LIGHT = dict(age=25, primary_platform="YouTube Shorts", daily_short_form_hours=0.8, total_screen_time_hours=3.5,
             scroll_sessions_day=3, avg_clip_duration_sec=18, swipes_per_minute=3, bedtime_scroll_min=5,
             total_sleep_hours=8, multitasking_score=1.5)
HEAVY = dict(age=25, primary_platform="TikTok", daily_short_form_hours=8.5, total_screen_time_hours=12,
             scroll_sessions_day=24, avg_clip_duration_sec=6, swipes_per_minute=14, bedtime_scroll_min=150,
             total_sleep_hours=4.8, multitasking_score=8.5)
