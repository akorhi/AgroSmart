from __future__ import annotations

import time

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def _unique_email() -> str:
    return f"ci.{int(time.time() * 1000)}@test.com"


def test_health_endpoint() -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    payload = res.json()
    assert payload["status"] == "ok"


def test_auth_flow_and_protected_routes() -> None:
    email = _unique_email()
    password = "Test12345"

    signup = client.post(
        "/api/auth/signup",
        json={"email": email, "password": password, "display_name": "CI User"},
    )
    assert signup.status_code == 200
    signup_data = signup.json()
    token = signup_data.get("token")
    refresh_token = signup_data.get("refresh_token")
    assert token
    assert refresh_token

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["user"]["email"] == email

    refresh = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert refresh.status_code == 200
    refreshed = refresh.json()
    assert refreshed.get("token")
    assert refreshed.get("refresh_token")

    dashboard = client.get("/api/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert dashboard.status_code == 200

    advanced_dashboard = client.get("/api/advanced/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert advanced_dashboard.status_code == 200


def test_core_advisory_endpoints() -> None:
    weather = client.post("/api/weather-insights", json={"location": "Pune"})
    assert weather.status_code == 200
    assert "current" in weather.json()

    crop = client.post(
        "/api/crop-recommendation",
        json={
            "soilType": "Black Soil",
            "location": "Pune",
            "season": "Kharif",
            "waterAvailability": "Moderate",
            "budget": "50000",
        },
    )
    assert crop.status_code == 200
    assert crop.json().get("recommendations")

    chat = client.post("/api/ai-chat", json={"messages": [{"role": "user", "content": "best watering time"}]})
    assert chat.status_code == 200
    assert "text/event-stream" in chat.headers.get("content-type", "")
