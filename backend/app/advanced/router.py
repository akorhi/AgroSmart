from __future__ import annotations

import os
import sqlite3
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException
from jose import JWTError, jwt
from app.core.config import DB_PATH, JWT_ALG, JWT_SECRET

from .schemas import (
    DiseaseFeedbackRequest,
    DiseaseDetectionRequest,
    ExplainabilityRequest,
    HarvestWindowRequest,
    IrrigationPlanRequest,
    MarketForecastRequest,
    NDVISimulationRequest,
    ProfitSimulationRequest,
    RiskPredictionRequest,
    SmartAlertRequest,
    VoiceAssistantRequest,
    YieldPredictionRequest,
)
from .service import AdvancedAIService, DBConfig, NotificationEngine

ADMIN_EMAILS = {
    x.strip().lower()
    for x in os.getenv("AGROSMART_ADMIN_EMAILS", "admin@agrosmart.ai").split(",")
    if x.strip()
}

service = AdvancedAIService(DBConfig(path=str(DB_PATH)))
notification_engine = NotificationEngine(service=service, interval_seconds=240)

router = APIRouter(prefix="/api/advanced", tags=["Advanced AI"])


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def get_current_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization token")

    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    token_type = str(payload.get("typ", "")).strip().lower()
    if token_type and token_type != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")

    user_id = int(payload.get("sub", 0))
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    conn = _connect()
    cur = conn.cursor()
    cur.execute("SELECT id, email FROM users WHERE id = ?", (user_id,))
    row = cur.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    return {"id": int(row["id"]), "email": str(row["email"])}


def require_admin(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if user["email"].lower() not in ADMIN_EMAILS:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


@router.on_event("startup")
async def _start_engine() -> None:
    notification_engine.start()


@router.on_event("shutdown")
async def _stop_engine() -> None:
    await notification_engine.stop()


@router.post("/disease-detection")
async def disease_detection(payload: DiseaseDetectionRequest) -> dict[str, Any]:
    return service.detect_disease_with_gradcam(payload.image, payload.crop)


@router.post("/disease-feedback")
async def disease_feedback(payload: DiseaseFeedbackRequest) -> dict[str, Any]:
    return service.save_disease_feedback(
        image_b64=payload.image,
        crop=payload.crop,
        predicted_label=payload.predicted_label,
        corrected_label=payload.corrected_label,
        is_crop=payload.is_crop,
        notes=payload.notes,
    )


@router.post("/market-forecast")
async def market_forecast(payload: MarketForecastRequest) -> dict[str, Any]:
    return service.forecast_market_lstm(payload.crop, payload.history, payload.days)


@router.post("/yield-prediction")
async def yield_prediction(payload: YieldPredictionRequest) -> dict[str, Any]:
    return service.predict_crop_yield(payload.model_dump())


@router.post("/explainability")
async def explainability(payload: ExplainabilityRequest) -> dict[str, Any]:
    return service.explain_prediction(payload.model_type, payload.features)


@router.post("/risk-prediction")
async def risk_prediction(payload: RiskPredictionRequest) -> dict[str, Any]:
    return service.predict_risk(payload.model_dump())


@router.post("/irrigation-plan")
async def irrigation_plan(payload: IrrigationPlanRequest) -> dict[str, Any]:
    return service.generate_irrigation_plan(payload.model_dump())


@router.post("/harvest-window")
async def harvest_window(payload: HarvestWindowRequest) -> dict[str, Any]:
    return service.recommend_harvest_window(payload.model_dump())


@router.post("/profit-simulation")
async def profit_simulation(payload: ProfitSimulationRequest) -> dict[str, Any]:
    return service.simulate_profit(payload.model_dump())


@router.post("/ndvi-simulation")
async def ndvi_simulation(payload: NDVISimulationRequest) -> dict[str, Any]:
    return service.simulate_ndvi(payload.image)


@router.post("/voice-assistant")
async def voice_assistant(payload: VoiceAssistantRequest) -> dict[str, Any]:
    return service.generate_voice_response(payload.query, payload.language, payload.farmer_profile)


@router.get("/dashboard")
async def personalized_dashboard(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return service.get_personalized_dashboard(user["id"])


@router.post("/alerts/generate")
async def generate_alerts(_: SmartAlertRequest, user: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    created = service.create_smart_alerts_for_all_users()
    return {"created": created, "triggered_by": user["email"]}


@router.get("/admin/analytics")
async def admin_analytics(_: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    return service.get_admin_analytics()
