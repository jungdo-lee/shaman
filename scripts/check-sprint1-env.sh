#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-.env.local}"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "FAIL: env file not found: $ENV_FILE"
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

fail_count=0

check_required() {
  local key="$1"
  local value="${!key:-}"
  if [[ -z "$value" || "$value" == "0x..." ]]; then
    echo "MISSING  $key"
    fail_count=$((fail_count + 1))
  else
    echo "OK       $key"
  fi
}

check_optional() {
  local key="$1"
  local value="${!key:-}"
  if [[ -z "$value" || "$value" == "0x..." ]]; then
    echo "OPTIONAL $key (not set)"
  else
    echo "OPTIONAL $key (set)"
  fi
}

echo "== Phase 1 / Sprint 1 preflight ($ENV_FILE) =="
echo
echo "[S1.1 Base Sepolia deploy required]"
check_required "BASE_SEPOLIA_RPC_URL"
check_required "DEPLOYER_PRIVATE_KEY"

echo
echo "[Deployment config required]"
check_required "SHAMAN_GAS_VAULT"
check_required "SHAMAN_INFRA_TREASURY"
check_required "GATE_GAS_BPS"
check_required "GATE_INFRA_BPS"
check_required "GATE_BURN_BPS"

echo
echo "[S1.2 server linkage required after deploy]"
check_required "SUPABASE_URL"
check_required "SUPABASE_SERVICE_ROLE_KEY"
check_required "JWT_SECRET"
check_optional "PROOF_OF_RITE_ADDRESS"
check_optional "SANCTUARY_GATE_ADDRESS"
check_optional "SHAMAN_TOKEN_ADDRESS"

echo
if [[ "$fail_count" -gt 0 ]]; then
  echo "Result: FAIL ($fail_count missing values)"
  exit 2
fi

echo "Result: OK (Sprint 1 deployment preflight passed)"
