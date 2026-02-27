from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class DiseaseDetectionRequest(BaseModel):
    image: str
    crop: str | None = None
    language: str = "en"


class DiseaseFeedbackRequest(BaseModel):
    image: str
    crop: str = ""
    predicted_label: str = ""
    corrected_label: str
    is_crop: bool = True
    notes: str = ""


class MarketForecastRequest(BaseModel):
    crop: str
    history: list[float] = Field(default_factory=list)
    days: int = Field(default=7, ge=3, le=14)


class YieldPredictionRequest(BaseModel):
    crop: str = "Wheat"
    area_ha: float = Field(default=1.0, gt=0)
    rainfall_mm: float = Field(default=700, ge=0)
    temperature_c: float = Field(default=28, ge=-10, le=60)
    humidity_pct: float = Field(default=65, ge=0, le=100)
    soil_ph: float = Field(default=6.8, ge=3.0, le=10.0)
    nitrogen: float = Field(default=45, ge=0)
    phosphorus: float = Field(default=25, ge=0)
    potassium: float = Field(default=35, ge=0)
    irrigation_score: float = Field(default=0.7, ge=0, le=1)
    seed_quality_score: float = Field(default=0.8, ge=0, le=1)
    pest_pressure: float = Field(default=0.25, ge=0, le=1)


class ExplainabilityRequest(BaseModel):
    model_type: str = "yield"
    features: dict[str, float] = Field(default_factory=dict)


class RiskPredictionRequest(BaseModel):
    crop: str
    location: str
    temperature_c: float = 29
    humidity_pct: float = 65
    rainfall_mm: float = 0
    wind_kmph: float = 8
    pest_reports_last_week: int = 2
    market_volatility: float = 0.12


class NDVISimulationRequest(BaseModel):
    image: str


class VoiceAssistantRequest(BaseModel):
    query: str
    language: str = "en"
    farmer_profile: dict[str, Any] = Field(default_factory=dict)


class SmartAlertRequest(BaseModel):
    location: str = ""
    crops: list[str] = Field(default_factory=list)


class IrrigationPlanRequest(BaseModel):
    crop: str = "Wheat"
    growth_stage: str = "Vegetative"
    area_ha: float = Field(default=1.0, gt=0)
    soil_moisture_pct: float = Field(default=38, ge=0, le=100)
    temperature_c: float = Field(default=30, ge=-10, le=60)
    humidity_pct: float = Field(default=62, ge=0, le=100)
    rainfall_forecast_mm: float = Field(default=0, ge=0)


class HarvestWindowRequest(BaseModel):
    crop: str = "Wheat"
    days_to_maturity: int = Field(default=12, ge=1, le=60)
    rain_next_7_days_mm: list[float] = Field(default_factory=lambda: [0, 0, 2, 5, 0, 0, 1])
    market_trend_pct: float = Field(default=1.2)


class ProfitSimulationRequest(BaseModel):
    crop: str = "Wheat"
    area_ha: float = Field(default=1.0, gt=0)
    expected_yield_t_ha: float = Field(default=3.5, gt=0)
    market_price_per_quintal: float = Field(default=2900, gt=0)
    input_cost_inr: float = Field(default=60000, ge=0)
    labour_cost_inr: float = Field(default=18000, ge=0)
