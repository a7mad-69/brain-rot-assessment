import json

from tests.conftest import HEAVY, LIGHT


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json() == {"status": "ok", "model_loaded": True}


def test_predict_ok_and_not_cached(client):
    r = client.post("/api/predict", json=HEAVY)
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"]["severity_key"] in {"low", "mild", "severe", "critical"}
    assert len(body["probabilities"]) == 4
    assert "not a medical diagnosis" in body["disclaimer"]
    assert r.headers["cache-control"] == "no-store"


def test_light_and_heavy_differ(client):
    a = client.post("/api/predict", json=LIGHT).json()["prediction"]["severity"]
    b = client.post("/api/predict", json=HEAVY).json()["prediction"]["severity"]
    assert b > a


def test_missing_field_is_422_with_field_name(client):
    payload = {k: v for k, v in LIGHT.items() if k != "age"}
    r = client.post("/api/predict", json=payload)
    assert r.status_code == 422 and r.json()["error"] == "validation_error"
    assert any(d["field"] == "age" for d in r.json()["detail"])


def test_out_of_bounds_and_wrong_type_rejected(client):
    assert client.post("/api/predict", json={**LIGHT, "age": 150}).status_code == 422
    assert client.post("/api/predict", json={**LIGHT, "total_sleep_hours": "lots"}).status_code == 422
    assert client.post("/api/predict", json={**LIGHT, "primary_platform": "Facebook"}).status_code == 422
    raw = json.dumps({**LIGHT, "swipes_per_minute": float("nan")})  # emits a bare NaN token
    r = client.post("/api/predict", content=raw, headers={"Content-Type": "application/json"})
    assert r.status_code == 422


def test_extra_fields_rejected(client):
    assert client.post("/api/predict", json={**LIGHT, "brain_fog_score": 9}).status_code == 422


def test_inconsistent_hours_rejected(client):
    r = client.post("/api/predict", json={**LIGHT, "daily_short_form_hours": 6, "total_screen_time_hours": 3})
    assert r.status_code == 422


def test_model_info_exposes_real_metrics(client):
    info = client.get("/api/model-info").json()
    assert info["model"] == "RandomForestClassifier"
    assert 0 < info["test"]["accuracy"] <= 1 and len(info["per_class"]) == 4
    assert "sustained_attention_span_sec" in info["excluded_features"]


def test_missing_model_gives_503(tmp_path):
    from fastapi.testclient import TestClient
    from app.main import create_app
    with TestClient(create_app(tmp_path, frontend_dist=tmp_path / "x")) as c:
        assert c.get("/api/health").json()["status"] == "degraded"
        assert c.post("/api/predict", json=LIGHT).status_code == 503
