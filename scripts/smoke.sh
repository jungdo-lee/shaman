#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-}"
if [[ -z "$BASE_URL" ]]; then
  echo "Usage: scripts/smoke.sh <base-url>"
  echo "Example: scripts/smoke.sh https://shaman-mauve.vercel.app"
  exit 1
fi

BASE_URL="${BASE_URL%/}"

check_status() {
  local path="$1"
  local expected="${2:-200}"
  local url="${BASE_URL}${path}"
  local code
  code="$(curl -sS -o /tmp/shaman_smoke.out -w "%{http_code}" "$url")"
  if [[ "$code" != "$expected" ]]; then
    echo "FAIL ${path} -> ${code} (expected ${expected})"
    head -c 400 /tmp/shaman_smoke.out || true
    echo
    exit 2
  fi
  echo "OK   ${path} -> ${code}"
}

echo "Running SHAMAN smoke tests against ${BASE_URL}"
check_status "/api/healthz" "200"
check_status "/api/gate" "200"
check_status "/api/stats" "200"
check_status "/" "200"

echo "Smoke test passed."
