# AgroSmart Secure Backend

FastAPI + SQLite backend for AgroSmart.

## Includes

- JWT auth (`/api/auth/signup`, `/api/auth/login`, `/api/auth/me`)
- Profile + dashboard + analytics + notifications APIs
- AI/ML APIs:
  - `/api/weather-insights`
  - `/api/crop-recommendation`
  - `/api/price-prediction`
  - `/api/pest-alerts`
  - `/api/diagnose-plant-disease`
  - `/api/diagnose-soil`
  - `/api/ai-chat` (SSE streaming)
  - `/api/advanced/disease-feedback` (stores corrected labels for retraining dataset)

## Run locally

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Optional security env:

```bash
export AGROSMART_JWT_SECRET="replace-with-strong-random-secret"
export GOOGLE_CLIENT_ID="your-google-oauth-client-id.apps.googleusercontent.com"
export AGROSMART_CORS_ORIGINS="http://localhost,http://127.0.0.1,http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080,http://localhost:8081,http://127.0.0.1:8081"
export AGROSMART_ACCESS_TOKEN_EXPIRES_MINUTES="60"
export AGROSMART_REFRESH_TOKEN_EXPIRES_DAYS="30"
export AGROSMART_DEV_SHOW_OTP="false"
export OPENAI_API_KEY="sk-..."
export OPENAI_MODEL="gpt-4.1-mini"
export OPENAI_TIMEOUT_SECONDS="45"
```

DB file auto-created: `backend/agrosmart.db`  
API docs: `http://localhost:8000/docs`
