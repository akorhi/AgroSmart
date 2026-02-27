# AgroSmart Final-Year Project (Secure AI/ML + Python)

Complete, executable, copyright-safe agriculture platform.

## Features

- Secure authentication (JWT + hashed passwords)
- User profile, dashboard analytics, location capture, notifications
- AI chat assistant (streaming SSE)
- Weather insights + farming tips
- Crop recommendation engine
- Price prediction engine
- Smart pest alerts
- Plant disease and soil diagnostics

## Tech

- Frontend: React + TypeScript + Vite + Tailwind + shadcn/ui
- Backend: FastAPI + SQLite
- Security: JWT auth, bcrypt password hashing, protected API routes
- Session model: short-lived access token + long-lived refresh token rotation

## VS Code Setup (Full Run)

Open this folder in VS Code: `/Users/asr/Downloads/AgroSmart`

### One command (recommended)

```sh
npm install
npm run dev:full
```

This starts:
- FastAPI backend on `http://127.0.0.1:8000`
- Vite frontend on `http://localhost:5173`

### Manual two-terminal mode

### Terminal 1: Backend

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Backend:
- API: `http://localhost:8000/api/health`
- Docs: `http://localhost:8000/docs`

### Terminal 2: Frontend

```sh
npm install
npm run dev
```

Frontend:
- `http://localhost:5173`

## Environment

Project root `.env`:

```sh
VITE_API_BASE_URL=http://127.0.0.1:8000/api
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

## Security Notes

- Passwords are stored as bcrypt hashes.
- Auth uses signed JWT access tokens.
- Refresh tokens are rotated and can be revoked on password changes.
- Protected endpoints require `Authorization: Bearer <token>`.
- SQLite DB is created at `backend/agrosmart.db`.

## AI Real-Time Connectivity

- Set backend env `OPENAI_API_KEY` to enable real-time GPT responses.
- `/api/ai-chat` streams model output from OpenAI when key is configured.
- Diagnosis/advisory endpoints use GPT-enhanced guidance with safe fallback when key is not set.

## Google Sign-In Setup

1. Create OAuth Client ID (Web) in Google Cloud Console.
2. Add authorized JavaScript origin: `http://localhost:5173`
3. Set:
   - Frontend `.env`: `VITE_GOOGLE_CLIENT_ID=...`
   - Backend env: `GOOGLE_CLIENT_ID=...`

If sign-up/sign-in fails, confirm backend is running on `http://localhost:8000`.
