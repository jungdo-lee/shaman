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
  if [[ -z "$value" ]]; then
    echo "MISSING  $key"
    fail_count=$((fail_count + 1))
  else
    echo "OK       $key"
  fi
}

check_optional() {
  local key="$1"
  local value="${!key:-}"
  if [[ -z "$value" ]]; then
    echo "OPTIONAL $key (not set)"
  else
    echo "OPTIONAL $key (set)"
  fi
}

echo "== SHAMAN env check ($ENV_FILE) =="
echo
echo "[Core - required]"
check_required "NEXT_PUBLIC_SUPABASE_URL"
check_required "NEXT_PUBLIC_SUPABASE_ANON_KEY"
check_required "SUPABASE_SERVICE_ROLE_KEY"
check_required "JWT_SECRET"

echo
echo "[Runtime - optional]"
check_optional "SHAMAN_BASE_URL"

echo
echo "[Onchain - optional but required for real consecration]"
check_optional "BASE_RPC_URL"
check_optional "DEPLOYER_PRIVATE_KEY"
check_optional "PROOF_OF_RITE_ADDRESS"
check_optional "SANCTUARY_GATE_ADDRESS"
check_optional "SHAMAN_TOKEN_ADDRESS"
check_optional "SHAMAN_GAS_VAULT"
check_optional "SHAMAN_INFRA_TREASURY"
check_optional "GATE_GAS_BPS"
check_optional "GATE_INFRA_BPS"
check_optional "GATE_BURN_BPS"

echo
echo "[ACP seller - optional]"
check_optional "SHAMAN_SELLER_WALLET_ADDRESS"
check_optional "SHAMAN_SELLER_ENTITY_ID"
check_optional "WHITELISTED_WALLET_PRIVATE_KEY"

echo
if [[ "$fail_count" -gt 0 ]]; then
  echo "Result: FAIL ($fail_count missing required keys)"
  exit 2
fi

if [[ -n "${BASE_RPC_URL:-}" && -n "${DEPLOYER_PRIVATE_KEY:-}" && -n "${PROOF_OF_RITE_ADDRESS:-}" ]]; then
  echo "Result: OK (core ready + onchain path ready)"
else
  echo "Result: OK (core ready; onchain path will run in mock mode)"
fi
