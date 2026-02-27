#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR/backend"

choose_port() {
  for p in 8000 8001 8002 8003; do
    if ! lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "$p"
      return 0
    fi
  done
  echo ""
  return 1
}

if curl -fsS http://127.0.0.1:8000/api/health >/dev/null 2>&1; then
  echo "[dev-backend] Reusing existing backend on http://127.0.0.1:8000"
  exec tail -f /dev/null
fi

PORT="$(choose_port || true)"
if [[ -z "${PORT}" ]]; then
  echo "[dev-backend] No free backend ports in 8000-8003. Stop conflicting process and retry."
  exit 1
fi

if [[ "$PORT" != "8000" ]]; then
  echo "[dev-backend] Port 8000 is busy. Starting backend on http://127.0.0.1:${PORT}"
else
  echo "[dev-backend] Starting backend on http://127.0.0.1:${PORT}"
fi

. .venv/bin/activate
exec uvicorn app.main:app --reload --host 127.0.0.1 --port "$PORT"
