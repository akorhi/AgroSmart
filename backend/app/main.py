from __future__ import annotations

import json
import math
import os
import re
import secrets
import sqlite3
import time
import base64
import io
import hashlib
import hmac
import numpy as np
from datetime import datetime, timedelta, timezone
from typing import Any, AsyncIterator, Iterable

import httpx
from PIL import Image, ImageFilter
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from jose import JWTError, jwt
from pydantic import BaseModel, Field
from app.advanced.router import router as advanced_router, service as advanced_service
from app.core.config import (
    ACCESS_TOKEN_EXPIRES_MINUTES,
    DB_PATH,
    JWT_ALG,
    JWT_SECRET,
    OPENAI_API_KEY,
    OPENAI_MODEL,
    OPENAI_TIMEOUT_SECONDS,
    REFRESH_TOKEN_EXPIRES_DAYS,
)

app = FastAPI(
    title="AgroSmart AI/ML API",
    description="Backend API for the AgroSmart final-year project.",
    version="2.0.0",
)
app.include_router(advanced_router)

def _parse_cors_origins() -> list[str]:
    raw = os.getenv(
        "AGROSMART_CORS_ORIGINS",
        "http://localhost,http://127.0.0.1,http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080,http://localhost:8081,http://127.0.0.1:8081",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_cors_origins(),
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
_RATE_LIMIT_BUCKETS: dict[str, list[float]] = {}


def normalize_email(email: str) -> str:
    value = (email or "").strip().lower()
    if not EMAIL_RE.fullmatch(value):
        raise HTTPException(status_code=400, detail="Invalid email format")
    return value


def validate_password_strength(password: str, *, minimum: int = 8) -> None:
    if len(password) < minimum:
        raise HTTPException(status_code=400, detail=f"Password must be at least {minimum} characters")
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise HTTPException(status_code=400, detail="Password must include at least one letter and one number")


def get_client_ip(request: Request) -> str:
    forwarded = (request.headers.get("x-forwarded-for") or "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def enforce_rate_limit(*, key: str, limit: int, window_seconds: int) -> None:
    now = time.time()
    window_start = now - window_seconds
    bucket = [ts for ts in _RATE_LIMIT_BUCKETS.get(key, []) if ts >= window_start]
    if len(bucket) >= limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
    bucket.append(now)
    _RATE_LIMIT_BUCKETS[key] = bucket


def hash_password(password: str) -> str:
    if not isinstance(password, str) or not password:
        raise ValueError("Invalid password")
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 200_000)
    return "pbkdf2_sha256$200000$" + base64.b64encode(salt).decode("utf-8") + "$" + base64.b64encode(digest).decode("utf-8")


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, rounds, salt_b64, digest_b64 = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        salt = base64.b64decode(salt_b64.encode("utf-8"))
        expected = base64.b64decode(digest_b64.encode("utf-8"))
        computed = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(rounds))
        return hmac.compare_digest(computed, expected)
    except Exception:
        return False


def db_connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = db_connect()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS profiles (
            user_id INTEGER PRIMARY KEY,
            display_name TEXT,
            avatar_url TEXT,
            bio TEXT,
            phone TEXT,
            location TEXT,
            farm_size_ha REAL,
            primary_crops TEXT,
            farming_type TEXT,
            irrigation_type TEXT,
            preferred_language TEXT DEFAULT 'en',
            notification_preferences TEXT,
            updated_at TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_analytics (
            user_id INTEGER PRIMARY KEY,
            queries_count INTEGER DEFAULT 0,
            last_active TEXT,
            village TEXT,
            district TEXT,
            state TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            type TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            link TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS app_statistics (
            stat_key TEXT PRIMARY KEY,
            stat_value TEXT NOT NULL,
            stat_title TEXT NOT NULL,
            stat_subtitle TEXT,
            display_order INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS auth_otps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            purpose TEXT NOT NULL,
            code_hash TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            used_at TEXT,
            attempts INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS auth_refresh_tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token_hash TEXT UNIQUE NOT NULL,
            expires_at TEXT NOT NULL,
            revoked_at TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )
    cur.execute("CREATE INDEX IF NOT EXISTS idx_auth_refresh_tokens_user_id ON auth_refresh_tokens(user_id)")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_auth_refresh_tokens_expires_at ON auth_refresh_tokens(expires_at)")

    seed_stats = [
        ("farmers_empowered", "1,250+", "Farmers Empowered", "Actively using AgroSmart tools", 1),
        ("villages_covered", "180+", "Villages Covered", "Across multiple agricultural zones", 2),
        ("queries_answered", "15,000+", "Queries Answered", "AI-guided farming support", 3),
        ("yield_improvement", "18%", "Avg Yield Improvement", "By better planning and diagnosis", 4),
    ]

    for row in seed_stats:
        cur.execute(
            "INSERT OR IGNORE INTO app_statistics (stat_key, stat_value, stat_title, stat_subtitle, display_order) VALUES (?, ?, ?, ?, ?)",
            row,
        )

    # Lightweight migration for existing profile tables.
    cur.execute("PRAGMA table_info(profiles)")
    existing_profile_cols = {r[1] for r in cur.fetchall()}
    for col_name, col_type in [
        ("farm_size_ha", "REAL"),
        ("primary_crops", "TEXT"),
        ("farming_type", "TEXT"),
        ("irrigation_type", "TEXT"),
    ]:
        if col_name not in existing_profile_cols:
            cur.execute(f"ALTER TABLE profiles ADD COLUMN {col_name} {col_type}")

    conn.commit()
    conn.close()


@app.on_event("startup")
def startup() -> None:
    init_db()


class SignUpRequest(BaseModel):
    email: str
    password: str
    display_name: str = ""


class LoginRequest(BaseModel):
    email: str
    password: str


class GoogleAuthRequest(BaseModel):
    id_token: str


class ChangePasswordRequest(BaseModel):
    currentPassword: str
    newPassword: str


class OTPRequest(BaseModel):
    email: str
    purpose: str = "login"


class OTPLoginRequest(BaseModel):
    email: str
    otp: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class RevokeTokenRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ForgotPasswordVerifyRequest(BaseModel):
    email: str
    otp: str
    new_password: str


class NotificationPreferences(BaseModel):
    pest_alerts: bool = True
    weather_alerts: bool = True
    price_alerts: bool = True
    email_notifications: bool = False


class ProfilePayload(BaseModel):
    display_name: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    phone: str | None = None
    location: str | None = None
    farm_size_ha: float | None = None
    primary_crops: str | None = None
    farming_type: str | None = None
    irrigation_type: str | None = None
    preferred_language: str = "en"
    notification_preferences: NotificationPreferences = Field(default_factory=NotificationPreferences)


class NotificationCreate(BaseModel):
    title: str
    message: str
    type: str = "info"
    link: str | None = None


class WeatherRequest(BaseModel):
    location: str


class CropRecommendationRequest(BaseModel):
    soilType: str = ""
    location: str = ""
    season: str = ""
    waterAvailability: str = ""
    landSize: str = ""
    currentCrops: str = ""
    budget: str = ""


class PricePredictionRequest(BaseModel):
    crop: str = "Wheat"
    timeframe: str = "3 months"


class PestAlertsRequest(BaseModel):
    location: str
    crops: list[str] = Field(default_factory=list)
    currentWeather: dict[str, Any] | None = None
    season: str | None = None


class DiagnoseRequest(BaseModel):
    image: str | None = None
    description: str | None = None
    language: str = "english"


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_access_token(user_id: int, email: str) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "typ": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRES_MINUTES),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def create_refresh_token(user_id: int, email: str) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "typ": "refresh",
        "jti": secrets.token_urlsafe(16),
        "exp": datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRES_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def store_refresh_token(user_id: int, refresh_token: str) -> None:
    payload = verify_token(refresh_token, required_type="refresh")
    expiry = payload.get("exp")
    expires_at = datetime.fromtimestamp(int(expiry), tz=timezone.utc).isoformat() if expiry else now_iso()
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO auth_refresh_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)",
        (user_id, hash_token(refresh_token), expires_at, now_iso()),
    )
    conn.commit()
    conn.close()


def issue_token_pair(user_id: int, email: str) -> dict[str, str]:
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id, email)
    store_refresh_token(user_id, refresh_token)
    return {"token": access_token, "refresh_token": refresh_token}


def is_refresh_token_active(user_id: int, refresh_token: str) -> bool:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT id, expires_at, revoked_at
        FROM auth_refresh_tokens
        WHERE user_id = ? AND token_hash = ?
        ORDER BY id DESC
        LIMIT 1
        """,
        (user_id, hash_token(refresh_token)),
    )
    row = cur.fetchone()
    conn.close()
    if not row:
        return False
    if row["revoked_at"] is not None:
        return False
    try:
        expires_at = datetime.fromisoformat(row["expires_at"])
    except ValueError:
        return False
    return expires_at > datetime.now(timezone.utc)


def revoke_refresh_token(refresh_token: str) -> None:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "UPDATE auth_refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE token_hash = ?",
        (now_iso(), hash_token(refresh_token)),
    )
    conn.commit()
    conn.close()


def revoke_all_user_refresh_tokens(user_id: int) -> None:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "UPDATE auth_refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE user_id = ?",
        (now_iso(), user_id),
    )
    conn.commit()
    conn.close()


def hash_otp(code: str) -> str:
    return hashlib.sha256(code.encode("utf-8")).hexdigest()


def issue_otp(email: str, purpose: str, ttl_minutes: int = 10) -> str:
    code = f"{secrets.randbelow(1000000):06d}"
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes)).isoformat()
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO auth_otps (email, purpose, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
        (email, purpose, hash_otp(code), expires_at, now_iso()),
    )
    conn.commit()
    conn.close()
    print(f"[AgroSmart OTP] purpose={purpose} email={email} code={code}")
    return code


def validate_otp(email: str, purpose: str, code: str) -> bool:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT id, code_hash, expires_at, used_at, attempts
        FROM auth_otps
        WHERE email = ? AND purpose = ?
        ORDER BY id DESC
        LIMIT 1
        """,
        (email, purpose),
    )
    row = cur.fetchone()
    if not row:
        conn.close()
        return False
    if row["used_at"] is not None or int(row["attempts"] or 0) >= 5:
        conn.close()
        return False

    try:
        expiry = datetime.fromisoformat(row["expires_at"])
    except ValueError:
        conn.close()
        return False

    if expiry < datetime.now(timezone.utc):
        conn.close()
        return False

    if hash_otp(code.strip()) != row["code_hash"]:
        cur.execute("UPDATE auth_otps SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
        conn.commit()
        conn.close()
        return False

    cur.execute("UPDATE auth_otps SET used_at = ? WHERE id = ?", (now_iso(), row["id"]))
    conn.commit()
    conn.close()
    return True


def verify_token(token: str, required_type: str | None = None) -> dict[str, Any]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    token_type = str(payload.get("typ", "")).strip().lower()
    if required_type and token_type and token_type != required_type:
        raise HTTPException(status_code=401, detail="Invalid token type")
    return payload


def get_current_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization token")

    token = authorization.split(" ", 1)[1]
    payload = verify_token(token, required_type="access")
    user_id = int(payload.get("sub", 0))

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id, email, created_at FROM users WHERE id = ?", (user_id,))
    row = cur.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=401, detail="User not found")

    return {"id": row["id"], "email": row["email"], "created_at": row["created_at"]}


def ensure_profile_exists(user_id: int, display_name: str = "") -> None:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT OR IGNORE INTO profiles
        (user_id, display_name, preferred_language, notification_preferences, updated_at)
        VALUES (?, ?, 'en', ?, ?)
        """,
        (user_id, display_name, json.dumps(NotificationPreferences().model_dump()), now_iso()),
    )
    cur.execute(
        "INSERT OR IGNORE INTO user_analytics (user_id, queries_count, last_active) VALUES (?, 0, ?)",
        (user_id, now_iso()),
    )
    cur.execute("SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ?", (user_id,))
    existing = int(cur.fetchone()["cnt"])
    if existing == 0:
        cur.execute(
            "INSERT INTO notifications (user_id, title, message, type, is_read, link, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)",
            (
                user_id,
                "Welcome to AgroSmart",
                "Start with AI Chat, Weather Insights, and ML Features for your farm planning.",
                "success",
                "/dashboard",
                now_iso(),
            ),
        )
    conn.commit()
    conn.close()


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {"status": "ok", "service": "AgroSmart AI/ML API", "timestamp": datetime.utcnow().isoformat()}


@app.post("/api/auth/signup")
async def signup(payload: SignUpRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    enforce_rate_limit(key=f"auth:signup:{client_ip}", limit=8, window_seconds=300)
    email = normalize_email(payload.email)
    validate_password_strength(payload.password, minimum=8)

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE email = ?", (email,))
    if cur.fetchone():
        conn.close()
        raise HTTPException(status_code=409, detail="Email already registered")

    password_hash = hash_password(payload.password)
    created_at = now_iso()
    cur.execute(
        "INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)",
        (email, password_hash, created_at),
    )
    user_id = cur.lastrowid
    conn.commit()
    conn.close()

    ensure_profile_exists(int(user_id), payload.display_name)
    token_pair = issue_token_pair(int(user_id), email)
    return {
        **token_pair,
        "user": {"id": int(user_id), "email": email, "created_at": created_at, "display_name": payload.display_name},
    }


@app.post("/api/auth/login")
async def login(payload: LoginRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    email = normalize_email(payload.email)
    enforce_rate_limit(key=f"auth:login:{client_ip}:{email}", limit=10, window_seconds=300)
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id, email, password_hash, created_at FROM users WHERE email = ?", (email,))
    row = cur.fetchone()
    conn.close()

    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    ensure_profile_exists(int(row["id"]))
    token_pair = issue_token_pair(int(row["id"]), row["email"])
    return {
        **token_pair,
        "user": {"id": row["id"], "email": row["email"], "created_at": row["created_at"]},
    }


@app.post("/api/auth/google")
async def auth_google(payload: GoogleAuthRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    enforce_rate_limit(key=f"auth:google:{client_ip}", limit=15, window_seconds=300)
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": payload.id_token},
            timeout=15,
        )
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Google token")

    token_data = resp.json()
    email = (token_data.get("email") or "").strip().lower()
    email_verified = str(token_data.get("email_verified", "false")).lower() == "true"
    aud = token_data.get("aud")
    expected_client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()

    if not email or not email_verified:
        raise HTTPException(status_code=401, detail="Google account email not verified")
    if expected_client_id and aud != expected_client_id:
        raise HTTPException(status_code=401, detail="Google token client mismatch")

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id, email, created_at FROM users WHERE email = ?", (email,))
    existing = cur.fetchone()

    if existing:
        user_id = int(existing["id"])
        created_at = existing["created_at"]
    else:
        random_password_hash = hash_password(secrets.token_urlsafe(32))
        created_at = now_iso()
        cur.execute(
            "INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)",
            (email, random_password_hash, created_at),
        )
        user_id = int(cur.lastrowid)
        conn.commit()

    conn.close()
    ensure_profile_exists(user_id)
    token_pair = issue_token_pair(user_id, email)
    return {
        **token_pair,
        "user": {"id": user_id, "email": email, "created_at": created_at},
    }


@app.post("/api/auth/otp/request")
async def request_otp(payload: OTPRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    email = normalize_email(payload.email)
    enforce_rate_limit(key=f"auth:otp-request:{client_ip}:{email}", limit=6, window_seconds=300)
    purpose = payload.purpose.strip().lower()
    if purpose not in {"login", "reset_password"}:
        raise HTTPException(status_code=400, detail="Invalid OTP purpose")

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE email = ?", (email,))
    user_exists = cur.fetchone() is not None
    conn.close()

    if purpose == "login" and not user_exists:
        raise HTTPException(status_code=404, detail="Account not found")

    code = issue_otp(email, purpose) if user_exists else ""
    show_code = os.getenv("AGROSMART_DEV_SHOW_OTP", "false").strip().lower() in {"1", "true", "yes"}
    result: dict[str, Any] = {"message": "If this email is registered, an OTP has been sent."}
    if show_code and code:
        result["otp_debug"] = code
    return result


@app.post("/api/auth/login-otp")
async def login_with_otp(payload: OTPLoginRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    email = normalize_email(payload.email)
    enforce_rate_limit(key=f"auth:login-otp:{client_ip}:{email}", limit=8, window_seconds=300)
    otp = payload.otp.strip()
    if not re.fullmatch(r"\d{6}", otp):
        raise HTTPException(status_code=400, detail="OTP must be 6 digits")

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id, email, created_at FROM users WHERE email = ?", (email,))
    row = cur.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Account not found")

    if not validate_otp(email, "login", otp):
        raise HTTPException(status_code=401, detail="Invalid or expired OTP")

    ensure_profile_exists(int(row["id"]))
    token_pair = issue_token_pair(int(row["id"]), row["email"])
    return {**token_pair, "user": {"id": row["id"], "email": row["email"], "created_at": row["created_at"]}}


@app.post("/api/auth/refresh")
async def refresh_access_token(payload: RefreshTokenRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    enforce_rate_limit(key=f"auth:refresh:{client_ip}", limit=30, window_seconds=300)
    refresh_token = payload.refresh_token.strip()
    if not refresh_token:
        raise HTTPException(status_code=400, detail="Missing refresh token")

    token_payload = verify_token(refresh_token, required_type="refresh")
    user_id = int(token_payload.get("sub", 0))
    email = str(token_payload.get("email", "")).strip().lower()
    if not user_id or not email:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    if not is_refresh_token_active(user_id, refresh_token):
        raise HTTPException(status_code=401, detail="Refresh token is invalid or revoked")

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id, email FROM users WHERE id = ?", (user_id,))
    row = cur.fetchone()
    conn.close()
    if not row or str(row["email"]).strip().lower() != email:
        raise HTTPException(status_code=401, detail="User not found")

    revoke_refresh_token(refresh_token)
    return issue_token_pair(user_id, email)


@app.post("/api/auth/logout")
async def logout(payload: RevokeTokenRequest) -> dict[str, Any]:
    refresh_token = payload.refresh_token.strip()
    if refresh_token:
        revoke_refresh_token(refresh_token)
    return {"message": "Signed out"}


@app.post("/api/auth/forgot-password/request-otp")
async def forgot_password_request(payload: ForgotPasswordRequest, request: Request) -> dict[str, Any]:
    email = normalize_email(payload.email)
    return await request_otp(OTPRequest(email=email, purpose="reset_password"), request)


@app.post("/api/auth/forgot-password/verify-otp")
async def forgot_password_verify(payload: ForgotPasswordVerifyRequest, request: Request) -> dict[str, Any]:
    client_ip = get_client_ip(request)
    email = normalize_email(payload.email)
    enforce_rate_limit(key=f"auth:forgot-verify:{client_ip}:{email}", limit=8, window_seconds=300)
    otp = payload.otp.strip()
    validate_password_strength(payload.new_password, minimum=8)
    if not re.fullmatch(r"\d{6}", otp):
        raise HTTPException(status_code=400, detail="OTP must be 6 digits")

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE email = ?", (email,))
    row = cur.fetchone()
    if not row:
        conn.close()
        return {"message": "If this email is registered, password can be reset with valid OTP."}

    if not validate_otp(email, "reset_password", otp):
        conn.close()
        raise HTTPException(status_code=401, detail="Invalid or expired OTP")

    cur.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(payload.new_password), row["id"]))
    conn.commit()
    conn.close()
    revoke_all_user_refresh_tokens(int(row["id"]))
    return {"message": "Password reset successful. Please sign in again."}


@app.get("/api/auth/me")
async def me(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT display_name FROM profiles WHERE user_id = ?", (current_user["id"],))
    p = cur.fetchone()
    conn.close()

    return {
        "user": {
            **current_user,
            "display_name": p["display_name"] if p else None,
        }
    }


@app.post("/api/auth/change-password")
async def change_password(payload: ChangePasswordRequest, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    validate_password_strength(payload.newPassword, minimum=8)

    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT password_hash FROM users WHERE id = ?", (current_user["id"],))
    row = cur.fetchone()

    if not row or not verify_password(payload.currentPassword, row["password_hash"]):
        conn.close()
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    cur.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(payload.newPassword), current_user["id"]))
    conn.commit()
    conn.close()
    revoke_all_user_refresh_tokens(int(current_user["id"]))
    return {"message": "Password changed successfully"}


@app.get("/api/profile")
async def get_profile(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ensure_profile_exists(current_user["id"])
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT * FROM profiles WHERE user_id = ?", (current_user["id"],))
    p = cur.fetchone()
    conn.close()

    prefs = NotificationPreferences().model_dump()
    if p and p["notification_preferences"]:
        try:
            prefs = json.loads(p["notification_preferences"])
        except json.JSONDecodeError:
            pass

    return {
        "profile": {
            "display_name": p["display_name"] if p else None,
            "avatar_url": p["avatar_url"] if p else None,
            "bio": p["bio"] if p else None,
            "phone": p["phone"] if p else None,
            "location": p["location"] if p else None,
            "farm_size_ha": p["farm_size_ha"] if p else None,
            "primary_crops": p["primary_crops"] if p else None,
            "farming_type": p["farming_type"] if p else None,
            "irrigation_type": p["irrigation_type"] if p else None,
            "preferred_language": (p["preferred_language"] if p else "en") or "en",
            "notification_preferences": prefs,
        }
    }


@app.put("/api/profile")
async def save_profile(payload: ProfilePayload, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ensure_profile_exists(current_user["id"])
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE profiles SET
            display_name = ?, avatar_url = ?, bio = ?, phone = ?, location = ?,
            farm_size_ha = ?, primary_crops = ?, farming_type = ?, irrigation_type = ?,
            preferred_language = ?, notification_preferences = ?, updated_at = ?
        WHERE user_id = ?
        """,
        (
            payload.display_name,
            payload.avatar_url,
            payload.bio,
            payload.phone,
            payload.location,
            payload.farm_size_ha,
            payload.primary_crops,
            payload.farming_type,
            payload.irrigation_type,
            payload.preferred_language,
            json.dumps(payload.notification_preferences.model_dump()),
            now_iso(),
            current_user["id"],
        ),
    )
    conn.commit()
    conn.close()
    return {"message": "Profile updated"}


@app.get("/api/dashboard")
async def dashboard(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ensure_profile_exists(current_user["id"])
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT display_name FROM profiles WHERE user_id = ?", (current_user["id"],))
    profile = cur.fetchone()
    cur.execute("SELECT queries_count, last_active, village, district, state FROM user_analytics WHERE user_id = ?", (current_user["id"],))
    analytics = cur.fetchone()
    conn.close()

    location = None
    if analytics:
        location = analytics["district"] or analytics["state"] or analytics["village"]

    return {
        "user": {
            "email": current_user["email"],
            "display_name": profile["display_name"] if profile else None,
            "created_at": current_user["created_at"],
        },
        "stats": {
            "queriesCount": analytics["queries_count"] if analytics else 0,
            "lastActive": analytics["last_active"] if analytics else now_iso(),
            "location": location,
        },
    }


@app.post("/api/analytics/page-view")
async def analytics_page_view(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ensure_profile_exists(current_user["id"])
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("UPDATE user_analytics SET last_active = ? WHERE user_id = ?", (now_iso(), current_user["id"]))
    conn.commit()
    conn.close()
    return {"ok": True}


class LocationPayload(BaseModel):
    village: str | None = None
    district: str | None = None
    state: str | None = None


@app.post("/api/analytics/location")
async def analytics_location(payload: LocationPayload, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ensure_profile_exists(current_user["id"])
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "UPDATE user_analytics SET village = ?, district = ?, state = ?, last_active = ? WHERE user_id = ?",
        (payload.village, payload.district, payload.state, now_iso(), current_user["id"]),
    )
    conn.commit()
    conn.close()
    return {"ok": True}


@app.post("/api/analytics/increment-query")
async def analytics_increment_query(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ensure_profile_exists(current_user["id"])
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "UPDATE user_analytics SET queries_count = COALESCE(queries_count, 0) + 1, last_active = ? WHERE user_id = ?",
        (now_iso(), current_user["id"]),
    )

    cur.execute("SELECT COUNT(*) as total_users FROM users")
    total_users = int(cur.fetchone()["total_users"])
    cur.execute("SELECT COALESCE(SUM(queries_count), 0) as total_queries FROM user_analytics")
    total_queries = int(cur.fetchone()["total_queries"])

    cur.execute(
        "UPDATE app_statistics SET stat_value = ? WHERE stat_key = 'farmers_empowered'",
        (f"{max(1250, total_users)}+",),
    )
    cur.execute(
        "UPDATE app_statistics SET stat_value = ? WHERE stat_key = 'queries_answered'",
        (f"{max(15000, total_queries)}+",),
    )

    conn.commit()
    conn.close()
    return {"ok": True}


@app.get("/api/analytics/location")
async def analytics_get_location(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT village, district, state FROM user_analytics WHERE user_id = ?", (current_user["id"],))
    row = cur.fetchone()
    conn.close()

    return {
        "location": {
            "village": row["village"] if row else None,
            "district": row["district"] if row else None,
            "state": row["state"] if row else None,
        }
    }


@app.get("/api/app-statistics")
async def app_statistics() -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("SELECT stat_key, stat_value, stat_title, stat_subtitle, display_order FROM app_statistics ORDER BY display_order ASC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return {"stats": rows}


@app.get("/api/notifications")
async def get_notifications(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "SELECT id, title, message, type, is_read, link, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
        (current_user["id"],),
    )
    items = [dict(r) for r in cur.fetchall()]
    conn.close()
    return {"notifications": items}


@app.post("/api/notifications")
async def create_notification(payload: NotificationCreate, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO notifications (user_id, title, message, type, is_read, link, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)",
        (current_user["id"], payload.title, payload.message, payload.type, payload.link, now_iso()),
    )
    notif_id = cur.lastrowid
    conn.commit()
    conn.close()
    return {"id": notif_id}


@app.patch("/api/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: int, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
        (notification_id, current_user["id"]),
    )
    conn.commit()
    conn.close()
    return {"ok": True}


@app.patch("/api/notifications/read-all")
async def mark_all_notifications_read(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (current_user["id"],))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.delete("/api/notifications/{notification_id}")
async def delete_notification(notification_id: int, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("DELETE FROM notifications WHERE id = ? AND user_id = ?", (notification_id, current_user["id"]))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.delete("/api/notifications")
async def clear_notifications(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    conn = db_connect()
    cur = conn.cursor()
    cur.execute("DELETE FROM notifications WHERE user_id = ?", (current_user["id"],))
    conn.commit()
    conn.close()
    return {"ok": True}


MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

HISTORICAL_PRICES: dict[str, list[dict[str, Any]]] = {
    "wheat": [{"month": "Jul", "price": 2100}, {"month": "Aug", "price": 2150}, {"month": "Sep", "price": 2200}, {"month": "Oct", "price": 2180}, {"month": "Nov", "price": 2250}, {"month": "Dec", "price": 2300}],
    "rice": [{"month": "Jul", "price": 2800}, {"month": "Aug", "price": 2850}, {"month": "Sep", "price": 2900}, {"month": "Oct", "price": 3000}, {"month": "Nov", "price": 3050}, {"month": "Dec", "price": 3100}],
    "onion": [{"month": "Jul", "price": 1200}, {"month": "Aug", "price": 1500}, {"month": "Sep", "price": 1800}, {"month": "Oct", "price": 2200}, {"month": "Nov", "price": 1900}, {"month": "Dec", "price": 1600}],
    "potato": [{"month": "Jul", "price": 800}, {"month": "Aug", "price": 900}, {"month": "Sep", "price": 1000}, {"month": "Oct", "price": 1100}, {"month": "Nov", "price": 1200}, {"month": "Dec", "price": 1150}],
    "tomato": [{"month": "Jul", "price": 1500}, {"month": "Aug", "price": 2000}, {"month": "Sep", "price": 2500}, {"month": "Oct", "price": 2200}, {"month": "Nov", "price": 1800}, {"month": "Dec", "price": 1600}],
    "cotton": [{"month": "Jul", "price": 6500}, {"month": "Aug", "price": 6600}, {"month": "Sep", "price": 6700}, {"month": "Oct", "price": 6800}, {"month": "Nov", "price": 6750}, {"month": "Dec", "price": 6900}],
    "soybean": [{"month": "Jul", "price": 4200}, {"month": "Aug", "price": 4300}, {"month": "Sep", "price": 4400}, {"month": "Oct", "price": 4500}, {"month": "Nov", "price": 4450}, {"month": "Dec", "price": 4550}],
    "maize": [{"month": "Jul", "price": 1800}, {"month": "Aug", "price": 1850}, {"month": "Sep", "price": 1900}, {"month": "Oct", "price": 1950}, {"month": "Nov", "price": 2000}, {"month": "Dec", "price": 2050}],
}


def _parse_months(timeframe: str) -> int:
    match = re.search(r"(\d+)", timeframe or "")
    if match:
        return max(1, min(12, int(match.group(1))))
    return 3


def openai_enabled() -> bool:
    return bool(OPENAI_API_KEY)


async def generate_openai_text(
    *,
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.2,
    max_tokens: int = 700,
) -> str | None:
    if not openai_enabled():
        return None
    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": OPENAI_MODEL,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    try:
        async with httpx.AsyncClient(timeout=OPENAI_TIMEOUT_SECONDS) as client:
            response = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
        if response.status_code != 200:
            return None
        data = response.json()
        return (data.get("choices", [{}])[0].get("message", {}) or {}).get("content")
    except Exception:
        return None


async def stream_openai_chat(messages: list[dict[str, str]]) -> AsyncIterator[str]:
    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": OPENAI_MODEL,
        "temperature": 0.2,
        "stream": True,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are AgroSmart AI assistant for farmers. Provide practical, safe, field-ready advice. "
                    "Use short sections, include immediate actions, and mention when to contact local agri experts."
                ),
            },
            *messages,
        ],
    }

    async with httpx.AsyncClient(timeout=OPENAI_TIMEOUT_SECONDS) as client:
        async with client.stream("POST", "https://api.openai.com/v1/chat/completions", headers=headers, json=payload) as resp:
            if resp.status_code != 200:
                detail = await resp.aread()
                raise HTTPException(status_code=502, detail=f"OpenAI streaming failed: {detail.decode('utf-8', 'ignore')[:200]}")
            async for line in resp.aiter_lines():
                if not line or not line.startswith("data: "):
                    continue
                raw = line[6:].strip()
                if raw == "[DONE]":
                    yield "data: [DONE]\n\n"
                    break
                try:
                    payload_line = json.loads(raw)
                    content = payload_line.get("choices", [{}])[0].get("delta", {}).get("content")
                    if not content:
                        continue
                    out = {"choices": [{"delta": {"content": content}}]}
                    yield f"data: {json.dumps(out)}\n\n"
                except json.JSONDecodeError:
                    continue


async def stream_chat_with_fallback(messages: list[dict[str, str]], latest: str) -> AsyncIterator[str]:
    try:
        async for chunk in stream_openai_chat(messages):
            yield chunk
    except Exception:
        for chunk in _stream_chunks(_generate_ai_text(latest)):
            yield chunk


def _generate_ai_text(seed_prompt: str, language: str = "english") -> str:
    prompt = seed_prompt.lower()
    if "soil" in prompt:
        return (
            "Soil Type: Loamy\n\n"
            "Quality: Good\n\n"
            "Recommendations:\n"
            "- Add compost every 20-30 days.\n"
            "- Maintain moderate irrigation and avoid waterlogging.\n"
            "- Use crop rotation with legumes to improve nitrogen.\n"
        )
    if "disease" in prompt or "symptom" in prompt or "plant" in prompt:
        return (
            "Likely Issue: Early fungal leaf spot (moderate severity)\n\n"
            "Immediate Action:\n"
            "- Remove highly infected leaves.\n"
            "- Spray neem-based biopesticide in evening.\n"
            "- Improve air circulation and avoid overhead watering.\n\n"
            "If symptoms worsen in 3-5 days, consult local agri extension officer."
        )
    if language.startswith("hi"):
        return "आपकी फसल के लिए अभी सिंचाई, पोषण संतुलन और रोग निगरानी पर ध्यान देना सबसे ज़रूरी है।"
    return (
        "For your farm, focus on moisture balance, preventive pest scouting, and timely nutrient application. "
        "I can give a crop-wise weekly plan if you share your crop and location."
    )


def _decode_data_uri_image(data_uri: str) -> Image.Image:
    if not data_uri.startswith("data:image/"):
        raise ValueError("Invalid image format")
    try:
        encoded = data_uri.split(",", 1)[1]
        raw = base64.b64decode(encoded)
        return Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception as exc:
        raise ValueError("Unable to decode image") from exc


def _image_entropy(img: Image.Image) -> float:
    hist = img.convert("L").histogram()
    total = sum(hist) or 1
    entropy = 0.0
    for h in hist:
        if h <= 0:
            continue
        p = h / total
        entropy -= p * math.log2(p)
    return entropy


def _edge_strength(img: Image.Image) -> float:
    edges = img.convert("L").filter(ImageFilter.FIND_EDGES)
    data = list(edges.getdata())
    return sum(data) / max(1, len(data))


def _plant_pixel_ratio(img: Image.Image) -> float:
    pixels = list(img.getdata())
    if not pixels:
        return 0.0
    greenish = 0
    for r, g, b in pixels:
        if g > r * 1.08 and g > b * 1.08 and g > 45:
            greenish += 1
    return greenish / len(pixels)


def _soil_pixel_ratio(img: Image.Image) -> float:
    pixels = list(img.getdata())
    if not pixels:
        return 0.0
    earthy = 0
    for r, g, b in pixels:
        if r > g >= b and r > 55 and g > 40:
            earthy += 1
    return earthy / len(pixels)


def _validate_agri_image(img: Image.Image, mode: str) -> tuple[bool, str]:
    width, height = img.size
    if width < 224 or height < 224:
        return False, "Image resolution is too low. Please upload a clearer close-up photo."

    arr = np.array(img, dtype=np.float32) / 255.0
    if arr.ndim != 3 or arr.shape[2] != 3:
        return False, "Invalid color channels in image. Please upload a standard crop photo."
    sat = np.max(arr, axis=2) - np.min(arr, axis=2)
    sat_mean = float(np.mean(sat))
    white_ratio = float(np.mean((arr[:, :, 0] > 0.9) & (arr[:, :, 1] > 0.9) & (arr[:, :, 2] > 0.9)))

    entropy = _image_entropy(img)
    edges = _edge_strength(img)
    plant_ratio = _plant_pixel_ratio(img)
    soil_ratio = _soil_pixel_ratio(img)

    if entropy < 4.0:
        return False, "Image looks too flat or edited. Please upload a real field photo."

    if edges < 8:
        return False, "Image is blurry. Please capture a sharper photo in daylight."

    if sat_mean < 0.12 and white_ratio > 0.28 and edges > 10:
        return False, "Image appears document/screenshot-like (text card/UI), not a real field crop photo."

    if mode == "plant":
        if plant_ratio < 0.06:
            return (
                False,
                "This does not look like a crop/leaf image. Please upload a clear close-up of the affected plant part.",
            )
    else:
        if soil_ratio < 0.08:
            return (
                False,
                "This does not look like soil. Please upload a clear soil surface photo (without UI screenshots).",
            )

    return True, ""


def _next_month_labels(count: int) -> list[str]:
    current_idx = datetime.now().month - 1
    return [MONTH_LABELS[(current_idx + i + 1) % 12] for i in range(count)]


def _fit_linear(prices: list[float]) -> tuple[float, float]:
    n = len(prices)
    xs = list(range(n))
    x_mean = sum(xs) / n
    y_mean = sum(prices) / n
    num = sum((x - x_mean) * (y - y_mean) for x, y in zip(xs, prices))
    den = sum((x - x_mean) ** 2 for x in xs) or 1
    slope = num / den
    intercept = y_mean - slope * x_mean
    return slope, intercept


def _forecast_with_smoothing(values: list[float], months: int) -> tuple[list[float], float]:
    if len(values) < 3:
        baseline = values[-1] if values else 1000.0
        return [baseline for _ in range(months)], 0.0

    # Blend long-term trend with short-term momentum and volatility damping.
    returns = []
    for i in range(1, len(values)):
        prev = max(1.0, values[i - 1])
        returns.append((values[i] - prev) / prev)
    short_r = sum(returns[-2:]) / min(2, len(returns))
    long_r = sum(returns) / len(returns)
    growth = (0.6 * short_r) + (0.4 * long_r)
    growth = max(-0.12, min(0.12, growth))

    slope, _ = _fit_linear(values)
    volatility = math.sqrt(sum((r - long_r) ** 2 for r in returns) / max(1, len(returns)))
    volatility = max(0.005, min(0.18, volatility))

    preds: list[float] = []
    last = values[-1]
    for step in range(1, months + 1):
        trend_push = slope * 0.4
        damping = max(0.55, 1.0 - (volatility * step))
        seasonal = math.sin((len(values) + step) / 2.2) * (volatility * 140)
        next_price = max(300.0, (last * (1 + growth * damping)) + trend_push + seasonal)
        preds.append(next_price)
        last = next_price
    return preds, volatility


def _weather_code_description(code: int) -> str:
    mapping = {0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 61: "Light rain", 80: "Rain showers", 95: "Thunderstorm"}
    return mapping.get(code, "Mixed weather")


def _priority(temp: float, humidity: float, rain: float) -> str:
    if temp > 35 or rain > 10:
        return "High"
    if humidity > 75:
        return "Medium"
    return "Low"


async def _geocode_location(client: httpx.AsyncClient, location: str) -> dict[str, Any]:
    geo_resp = await client.get(
        "https://geocoding-api.open-meteo.com/v1/search",
        params={"name": location, "count": 1, "language": "en", "format": "json"},
        timeout=15,
    )
    geo_resp.raise_for_status()
    geo = geo_resp.json()
    if not geo.get("results"):
        raise HTTPException(status_code=404, detail="Location not found")
    return geo["results"][0]


@app.post("/api/weather-insights")
async def weather_insights(payload: WeatherRequest) -> dict[str, Any]:
    async with httpx.AsyncClient() as client:
        place = await _geocode_location(client, payload.location)
        weather_resp = await client.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": place["latitude"],
                "longitude": place["longitude"],
                "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum",
                "timezone": "auto",
                "forecast_days": 7,
            },
            timeout=20,
        )
        weather_resp.raise_for_status()
        weather = weather_resp.json()

    current = weather.get("current", {})
    tips = [
        {
            "title": "Irrigation Planning",
            "description": "Use early morning irrigation and reduce water amount if precipitation is expected in 24 hours.",
            "priority": _priority(float(current.get("temperature_2m", 28)), float(current.get("relative_humidity_2m", 60)), float(current.get("precipitation", 0))),
        },
        {
            "title": "Disease Prevention",
            "description": "Maintain field airflow and avoid late-evening watering to reduce fungal pressure.",
            "priority": "Medium",
        },
        {
            "title": "Field Operations",
            "description": f"Current condition: {_weather_code_description(int(current.get('weather_code', 2)))}. Schedule sprays during low-wind windows.",
            "priority": "Low",
        },
    ]

    return {
        "location": f"{place.get('name')}, {place.get('country')}",
        "current": weather.get("current", {}),
        "daily": weather.get("daily", {}),
        "farmingTips": tips,
    }


@app.post("/api/crop-recommendation")
async def crop_recommendation(payload: CropRecommendationRequest) -> dict[str, Any]:
    season = (payload.season or "").strip().lower()
    soil = (payload.soilType or "").strip().lower()
    water = (payload.waterAvailability or "").strip().lower()
    location = (payload.location or "").strip().lower()
    raw_budget = str(payload.budget or "").strip().replace(",", "")
    try:
        budget = float(raw_budget) if raw_budget else 0.0
    except ValueError:
        raise HTTPException(status_code=400, detail="Budget must be a valid number")

    candidates = [
        {"crop": "Wheat", "expectedYield": "18-22 quintal/acre", "profitMargin": "22-30%", "growingDuration": "110-130 days"},
        {"crop": "Rice", "expectedYield": "20-26 quintal/acre", "profitMargin": "18-25%", "growingDuration": "120-150 days"},
        {"crop": "Soybean", "expectedYield": "10-14 quintal/acre", "profitMargin": "20-28%", "growingDuration": "90-110 days"},
        {"crop": "Cotton", "expectedYield": "8-12 quintal/acre", "profitMargin": "25-35%", "growingDuration": "150-180 days"},
        {"crop": "Maize", "expectedYield": "16-22 quintal/acre", "profitMargin": "18-24%", "growingDuration": "95-120 days"},
    ]

    recommendations: list[dict[str, Any]] = []
    for i, crop in enumerate(candidates):
        score = 58 + (4 * (4 - i))
        reasons = []
        if "kharif" in season and crop["crop"] in {"Rice", "Soybean", "Maize"}:
            score += 10
            reasons.append("Kharif-season compatible")
        if "rabi" in season and crop["crop"] in {"Wheat"}:
            score += 10
            reasons.append("Rabi-season fit")
        if "black" in soil and crop["crop"] in {"Cotton", "Soybean"}:
            score += 8
            reasons.append("Performs well in black soil")
        if "alluvial" in soil and crop["crop"] in {"Wheat", "Rice"}:
            score += 8
            reasons.append("Matches alluvial soil profile")
        if "limited" in water and crop["crop"] in {"Rice", "Cotton"}:
            score -= 12
            reasons.append("Needs higher water than current availability")
        if budget > 0 and budget < 30000 and crop["crop"] in {"Cotton"}:
            score -= 10
            reasons.append("Higher input cost vs current budget")
        if any(x in location for x in ("punjab", "haryana", "uttar pradesh")) and crop["crop"] in {"Wheat", "Rice"}:
            score += 4
            reasons.append("Strong regional suitability")
        if any(x in location for x in ("maharashtra", "gujarat")) and crop["crop"] in {"Cotton", "Soybean"}:
            score += 4
            reasons.append("Regional adoption and market linkage")

        conf = max(45, min(95, score))
        rec = {
            **crop,
            "confidenceScore": conf,
            "requiredInputs": ["Certified seeds", "Balanced NPK plan", "Timely weeding"],
            "riskFactors": ["Delayed rainfall", "Pest spike during humid weeks"],
            "marketDemand": "High" if conf > 78 else "Medium",
            "sustainabilityTips": ["Adopt drip/sprinkler where possible", "Use biofertilizers and mulch"],
            "reasoning": "; ".join(reasons[:3]) if reasons else f"{crop['crop']} has balanced suitability for your profile.",
        }
        recommendations.append(rec)

    recommendations.sort(key=lambda x: x["confidenceScore"], reverse=True)
    response_payload = {
        "recommendations": recommendations[:5],
        "generalAdvice": "Select top 2 crops and allocate land in split ratio to reduce market and climate risk.",
        "seasonalTips": "Start nursery/seed treatment early and align sowing with first stable rainfall window.",
    }
    llm_text = await generate_openai_text(
        system_prompt=(
            "You are an agronomy advisor. Provide concise practical crop planning guidance with clear action points. "
            "Keep response under 120 words and avoid unsafe chemical advice."
        ),
        user_prompt=(
            f"Farmer profile: soil={payload.soilType}, season={payload.season}, water={payload.waterAvailability}, "
            f"location={payload.location}, land={payload.landSize}, budget={payload.budget}. "
            f"Top crop suggestions: {[r['crop'] for r in recommendations[:3]]}. "
            "Return two lines: General Advice: ... and Seasonal Tip: ..."
        ),
        temperature=0.2,
        max_tokens=180,
    )
    if llm_text:
        for line in llm_text.splitlines():
            clean = line.strip()
            if clean.lower().startswith("general advice:"):
                response_payload["generalAdvice"] = clean.split(":", 1)[1].strip() or response_payload["generalAdvice"]
            elif clean.lower().startswith("seasonal tip:"):
                response_payload["seasonalTips"] = clean.split(":", 1)[1].strip() or response_payload["seasonalTips"]
    return response_payload


@app.post("/api/price-prediction")
async def price_prediction(payload: PricePredictionRequest) -> dict[str, Any]:
    crop = (payload.crop or "wheat").strip().lower()
    history = HISTORICAL_PRICES.get(crop, HISTORICAL_PRICES["wheat"])
    months = _parse_months(payload.timeframe)
    values = [float(item["price"]) for item in history]
    predicted_values, volatility = _forecast_with_smoothing(values, months)

    predictions = []
    for idx, (label, forecast) in enumerate(zip(_next_month_labels(months), predicted_values)):
        predicted = max(300, int(forecast))
        spread_ratio = 0.04 + min(0.11, volatility * 1.3) + (idx * 0.006)
        span = int(max(70, predicted * spread_ratio))
        confidence = max(52, min(92, int(90 - (volatility * 180) - (idx * 3))))
        predictions.append(
            {
                "month": label,
                "predictedPrice": predicted,
                "confidence": confidence,
                "range": {"low": predicted - span, "high": predicted + span},
            }
        )

    current_price = int(values[-1])
    trend_delta = round(((predictions[-1]["predictedPrice"] - current_price) / current_price) * 100, 1)
    trend = "bullish" if trend_delta > 2 else "bearish" if trend_delta < -2 else "stable"
    risk = "high" if (abs(trend_delta) > 12 or volatility > 0.11) else "medium" if (abs(trend_delta) > 6 or volatility > 0.07) else "low"

    return {
        "currentPrice": current_price,
        "predictions": predictions,
        "trend": trend,
        "trendPercentage": trend_delta,
        "factors": [
            {"factor": "Seasonal Supply", "impact": "positive" if trend == "bullish" else "neutral", "description": "Harvest and arrivals shape short-term pricing."},
            {"factor": "Weather Variability", "impact": "negative" if risk != "low" else "neutral", "description": "Unexpected rainfall/heat can affect yield and prices."},
            {"factor": "Market Demand", "impact": "positive", "description": "Festival and processing demand can raise procurement rates."},
        ],
        "recommendation": "Stagger sales in 2-3 lots instead of single-day bulk selling.",
        "riskLevel": risk,
        "bestTimeToSell": predictions[-1]["month"],
        "marketInsights": "Track mandi arrivals weekly and compare with MSP/private trader offers.",
        "historicalPrices": history,
    }


@app.post("/api/pest-alerts")
async def pest_alerts(payload: PestAlertsRequest) -> dict[str, Any]:
    crops = payload.crops or ["Rice"]
    location = payload.location
    season = payload.season or "Current"
    weather_info = payload.currentWeather or {}

    if not weather_info:
        try:
            async with httpx.AsyncClient() as client:
                place = await _geocode_location(client, location)
                wr = await client.get(
                    "https://api.open-meteo.com/v1/forecast",
                    params={
                        "latitude": place["latitude"],
                        "longitude": place["longitude"],
                        "current": "temperature_2m,relative_humidity_2m,precipitation",
                        "timezone": "auto",
                    },
                    timeout=15,
                )
                wr.raise_for_status()
                current = wr.json().get("current", {})
                weather_info = {"temperature": current.get("temperature_2m"), "humidity": current.get("relative_humidity_2m"), "precipitation": current.get("precipitation")}
        except Exception:
            weather_info = {"temperature": 29, "humidity": 68, "precipitation": 0}

    humidity = float(weather_info.get("humidity", 68))
    temp = float(weather_info.get("temperature", 29))
    overall = "high" if humidity > 75 else "medium" if humidity > 60 else "low"

    alerts = []
    for idx, crop in enumerate(crops[:5]):
        pest_name = "Stem Borer" if crop.lower() in {"rice", "maize"} else "Aphid/Whitefly Complex"
        severity = "high" if humidity > 70 and idx < 2 else "medium"
        alerts.append(
            {
                "id": f"alert-{idx + 1}",
                "pest": pest_name,
                "type": "pest",
                "severity": severity,
                "affectedCrops": [crop],
                "probability": max(45, min(92, int(humidity * 0.9))),
                "symptoms": ["Leaf yellowing", "Reduced vigor", "Visible pest clusters on leaf undersides"],
                "preventiveMeasures": ["Install pheromone/sticky traps", "Maintain field sanitation", "Avoid excess nitrogen dose"],
                "organicTreatment": ["Neem oil spray (3 ml/L)", "Beauveria bassiana application"],
                "chemicalTreatment": ["Use label-recommended insecticide only when ETL is crossed"],
                "bestSprayTime": "Early morning or late afternoon with low wind",
                "economicImpact": "Potential 10-20% yield reduction if unmanaged",
                "timeWindow": "Next 7-10 days",
            }
        )

    response_payload = {
        "alerts": alerts,
        "weatherRiskAnalysis": f"{season} conditions in {location} show temperature {temp}C and humidity {humidity}%, favoring pest activity.",
        "overallRiskLevel": overall,
        "generalRecommendations": [
            "Scout the field every 2 days during humid spells.",
            "Follow threshold-based spraying; avoid prophylactic overuse.",
            "Use mixed strategy: cultural + biological + chemical controls.",
        ],
        "monitoringSchedule": "Twice per week, with extra scouting after rainfall.",
        "currentWeather": weather_info,
    }
    llm_text = await generate_openai_text(
        system_prompt=(
            "You are an integrated pest management advisor. Give short, practical and safe field guidance. "
            "No dosage claims beyond generic label-following advice."
        ),
        user_prompt=(
            f"Location={location}, season={season}, temperature={temp}, humidity={humidity}, crops={crops[:5]}. "
            f"Current risk={overall}. Create one-line weather risk analysis and 3 short recommendations.\n"
            "Format:\nWeatherRisk: ...\n1. ...\n2. ...\n3. ..."
        ),
        temperature=0.2,
        max_tokens=220,
    )
    if llm_text:
        recs: list[str] = []
        for line in llm_text.splitlines():
            clean = line.strip()
            if clean.lower().startswith("weatherrisk:"):
                response_payload["weatherRiskAnalysis"] = clean.split(":", 1)[1].strip() or response_payload["weatherRiskAnalysis"]
            elif re.match(r"^\d+\.\s+", clean):
                recs.append(re.sub(r"^\d+\.\s+", "", clean))
        if recs:
            response_payload["generalRecommendations"] = recs[:3]
    return response_payload


@app.post("/api/diagnose-plant-disease")
async def diagnose_plant_disease(payload: DiagnoseRequest) -> dict[str, str]:
    if not payload.image and not payload.description:
        raise HTTPException(status_code=400, detail="Either image or description is required")
    model_signal = ""
    if payload.image:
        try:
            img = _decode_data_uri_image(payload.image)
            valid, reason = _validate_agri_image(img, "plant")
            if not valid:
                return {
                    "diagnosis": (
                        "Unable to provide reliable disease diagnosis from this image.\n\n"
                        f"Reason: {reason}\n\n"
                        "Please upload a real crop photo:\n"
                        "- Close-up of affected leaf/stem/fruit\n"
                        "- Natural daylight\n"
                        "- No screenshots, text overlays, or edited images"
                    )
                }
            # Run stricter ML gate + detector from advanced pipeline for image inputs.
            advanced_result = advanced_service.detect_disease_with_gradcam(payload.image, payload.crop or "Unknown")
            if (advanced_result.get("disease") or "").lower() == "invalid image input":
                rejection_reason = str((advanced_result.get("evaluation") or {}).get("note") or "Image quality gate rejected this image.")
                return {
                    "diagnosis": (
                        "Unable to provide reliable disease diagnosis from this image.\n\n"
                        f"Reason: {rejection_reason}\n\n"
                        "Please upload a real crop photo:\n"
                        "- Close-up of affected leaf/stem/fruit\n"
                        "- Natural daylight\n"
                        "- No IDs, screenshots, text cards, or edited images"
                    )
                }
            model_signal = (
                f"Model image findings: disease={advanced_result.get('disease')}, "
                f"severity={advanced_result.get('severity')}, confidence={advanced_result.get('confidence')}."
            )
        except ValueError as exc:
            return {
                "diagnosis": (
                    "Unable to read uploaded image.\n\n"
                    f"Reason: {str(exc)}\n"
                    "Please upload a valid JPG/PNG crop photo."
                )
            }
    source = model_signal if payload.image else (payload.description or "")
    diagnosis = await generate_openai_text(
        system_prompt=(
            "You are a crop disease triage assistant. Give practical first-step guidance, likely issue, confidence note, "
            "and when to escalate to local agronomist. Keep response concise and safe."
        ),
        user_prompt=(
            f"Language: {payload.language}. Farmer input: {source}. "
            "Return: Likely Issue, Immediate Actions (3 bullets), Next 3-day Monitoring, Escalation trigger."
        ),
        temperature=0.2,
        max_tokens=420,
    ) or _generate_ai_text(f"plant disease {source}", payload.language)
    return {"diagnosis": diagnosis}


@app.post("/api/diagnose-soil")
async def diagnose_soil(payload: DiagnoseRequest) -> dict[str, str]:
    if not payload.image and not payload.description:
        raise HTTPException(status_code=400, detail="Either image or description is required")
    if payload.image:
        try:
            img = _decode_data_uri_image(payload.image)
            valid, reason = _validate_agri_image(img, "soil")
            if not valid:
                return {
                    "diagnosis": (
                        "Unable to provide reliable soil analysis from this image.\n\n"
                        f"Reason: {reason}\n\n"
                        "Please upload a real soil photo:\n"
                        "- Bare soil surface (not leaf/crop)\n"
                        "- Good natural light\n"
                        "- No screenshots or edited images"
                    )
                }
        except ValueError as exc:
            return {
                "diagnosis": (
                    "Unable to read uploaded image.\n\n"
                    f"Reason: {str(exc)}\n"
                    "Please upload a valid JPG/PNG soil photo."
                )
            }
    source = "soil image texture" if payload.image else (payload.description or "")
    diagnosis = await generate_openai_text(
        system_prompt=(
            "You are a soil health advisor. Provide practical, low-risk recommendations with short actionable steps."
        ),
        user_prompt=(
            f"Language: {payload.language}. Soil observation: {source}. "
            "Return: Soil condition summary, likely issue, and 4 action points for next 2 weeks."
        ),
        temperature=0.2,
        max_tokens=360,
    ) or _generate_ai_text(f"soil analysis {source}", payload.language)
    return {"diagnosis": diagnosis}


def _stream_chunks(text: str) -> Iterable[str]:
    words = text.split()
    for word in words:
        data = {"choices": [{"delta": {"content": f"{word} "}}]}
        yield f"data: {json.dumps(data)}\n\n"
    yield "data: [DONE]\n\n"


@app.post("/api/ai-chat")
async def ai_chat(payload: ChatRequest, request: Request) -> StreamingResponse:
    client_ip = get_client_ip(request)
    enforce_rate_limit(key=f"api:ai-chat:{client_ip}", limit=40, window_seconds=300)
    latest = payload.messages[-1].content if payload.messages else "Need agricultural guidance"
    latest = (latest or "").strip()
    if not latest:
        latest = "Need agricultural guidance"
    if len(latest) > 2000:
        raise HTTPException(status_code=400, detail="Message is too long. Keep it under 2000 characters.")
    if openai_enabled():
        messages = [{"role": m.role if m.role in {"user", "assistant", "system"} else "user", "content": m.content} for m in payload.messages[-15:]]
        return StreamingResponse(stream_chat_with_fallback(messages, latest), media_type="text/event-stream")
    answer = _generate_ai_text(latest)
    return StreamingResponse(_stream_chunks(answer), media_type="text/event-stream")
