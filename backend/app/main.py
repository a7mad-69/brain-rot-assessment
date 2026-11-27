"""FastAPI application. No user answers are logged or stored."""
from __future__ import annotations

import logging
import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import FRONTEND_DIST, NUMERIC_FEATURES, PLATFORMS, TIERS
from .model_service import ModelService, ModelUnavailable
from .schemas import AssessmentInput, PredictionResponse

log = logging.getLogger("brain-rot")
RATE_LIMIT, RATE_WINDOW = int(os.getenv("RATE_LIMIT_PER_MIN", "60")), 60.0


def create_app(artifact_dir: Path | str | None = None, frontend_dist: Path | None = None) -> FastAPI:
    state: dict = {"service": None, "error": None}

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        try:
            state["service"] = ModelService.load(artifact_dir)
        except ModelUnavailable as exc:
            state["error"] = str(exc)
            log.error(str(exc))
        yield

    app = FastAPI(title="Brain Rot Assessment API", version="1.0.0", lifespan=lifespan,
                  docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)

    origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"],
                       allow_headers=["Content-Type"], max_age=600)

    hits: dict[str, deque] = defaultdict(deque)

    @app.middleware("http")
    async def protect(request: Request, call_next):
        if request.url.path == "/api/predict":
            ip, now = (request.client.host if request.client else "unknown"), time.monotonic()
            q = hits[ip]
            while q and now - q[0] > RATE_WINDOW:
                q.popleft()
            if len(q) >= RATE_LIMIT:
                return JSONResponse({"error": "rate_limited", "message": "Too many requests. Please wait a moment."},
                                    status_code=429, headers={"Retry-After": "30"})
            q.append(now)
        response = await call_next(request)
        response.headers.update({"X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
                                 "X-Frame-Options": "DENY"})
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_: Request, exc: RequestValidationError):
        detail = [{"field": ".".join(str(p) for p in e["loc"][1:]) or "body", "message": e["msg"]} for e in exc.errors()]
        return JSONResponse({"error": "validation_error", "message": "Some answers are invalid.", "detail": detail},
                            status_code=422)

    @app.exception_handler(Exception)
    async def unhandled(_: Request, exc: Exception):
        log.exception("Unhandled error")  # message only; request bodies are never logged
        return JSONResponse({"error": "server_error", "message": "Something went wrong on our side."}, status_code=500)

    def service() -> ModelService:
        if state["service"] is None:
            raise ModelUnavailable(state["error"] or "Model not loaded.")
        return state["service"]

    @app.exception_handler(ModelUnavailable)
    async def unavailable(_: Request, exc: ModelUnavailable):
        return JSONResponse({"error": "model_unavailable", "message": "The prediction model is not available right now."},
                            status_code=503)

    @app.get("/api/health")
    def health():
        return {"status": "ok" if state["service"] else "degraded", "model_loaded": state["service"] is not None}

    @app.get("/api/model-info")
    def model_info():
        s = service()
        m = s.metrics
        return {
            "model": m["model"], "n_train": m["n_train"], "n_test": m["n_test"], "test": m["test"],
            "per_class": m["per_class"], "confusion_matrix": m["confusion_matrix"],
            "feature_importance": m["feature_importance"], "features": m["features"],
            "excluded_features": m["excluded_features"], "leakage_check": m["leakage_check"],
            "hyperparameters": m["hyperparameters"],
            "dataset": {"n_records": s.reference["n_records"], "tier_distribution": s.reference["tier_distribution"]},
            "tiers": TIERS, "platforms": PLATFORMS,
            "bounds": {f.name: {"min": f.min, "max": f.max, "label": f.label, "unit": f.unit} for f in NUMERIC_FEATURES},
        }

    @app.post("/api/predict", response_model=PredictionResponse)
    def predict(payload: AssessmentInput):
        return service().predict(payload)

    dist = Path(frontend_dist or FRONTEND_DIST)
    if (dist / "index.html").exists():  # single-service deployment: serve the built React app
        app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

        @app.get("/{path:path}", include_in_schema=False)
        def spa(path: str):
            if path.startswith("api/"):
                return JSONResponse({"error": "not_found", "message": "Unknown endpoint."}, status_code=404)
            f = (dist / path).resolve()
            return FileResponse(f if f.is_file() and dist.resolve() in f.parents else dist / "index.html")

    return app


app = create_app()
