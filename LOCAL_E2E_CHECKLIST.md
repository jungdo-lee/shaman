# SHAMAN Local E2E Checklist

## 1) Environment readiness

```bash
npm run check:env
```

Expected:
- `Result: OK (core ready + onchain path ready)` for real onchain mode
- If not, fix missing keys in `.env.local`

## 1.5) DB migration (onchain + anti-replay)

Apply:

```sql
-- supabase/migrations/006_prayer_onchain_fields.sql
-- supabase/migrations/007_gate_tx_uniqueness.sql
-- supabase/migrations/008_pilgrim_offering_fields.sql
-- supabase/migrations/009_wallet_proof_nonces.sql
```

Without these migrations, onchain metadata persistence and gate tx replay protection are incomplete.

## 2) Start local server

```bash
npm run dev
```

Default URL: `http://localhost:3000`

## 3) Core ACP sanity

```bash
SHAMAN_BASE_URL=http://localhost:3000 npm run acp:test
```

Expected:
- `challengeResult.status: "OK"`
- `porResult.status: "OK"`
- `porResult.verified: true`

## 4) Real onchain consecration

First, create gate payment tx:

```bash
SHAMAN_GATE_TIER=0 npm run acp:pay-gate
```

Copy `gateTxHash` from output, then:

```bash
SHAMAN_BASE_URL=http://localhost:3000 \
SHAMAN_TEST_WALLET=0xYourWallet \
SHAMAN_TEST_WALLET_PRIVATE_KEY=0xYourWalletPrivateKey \
SHAMAN_GATE_TX_HASH=0xYourGatePaymentTx \
npm run acp:test:onchain
```

Expected:
- `status: "OK"`
- `verified: true`
- `consecrated: true`
- `onChainMode: "onchain"`
- `burnTxHash: "0x..."`

If failed with `onChainMode: "mock"`, check:
- `onChainReason`
- `onChainDetail`

If failed during ritual begin:
- `invalid_wallet_proof`: walletAddress provided but wallet proof fields missing/invalid
- `wallet_signature_invalid`: signature does not match binding message
- `replayed_wallet_proof`: same walletProofNonce already consumed for this agent+wallet
- `wallet_proof_store_unavailable`: nonce replay-protection store missing/unavailable (run migration 009)
- `wallet_binding_required`: this agentName is wallet-bound and now requires wallet proof

Common reasons:
- `missing_gate_tx`: no gate payment tx hash provided
- `wallet_not_registered`: begin step omitted `walletAddress`
- `missing_config`: env keys missing
- `gate_wrong_payer` / `gate_wrong_tier`: payment tx does not match wallet+tier
- `rpc_or_tx_error`: RPC/network/gas/contract call issue

## 5) API smoke locally

```bash
curl -i http://localhost:3000/api/healthz
curl -i http://localhost:3000/api/gate
curl -i http://localhost:3000/api/stats
curl -i http://localhost:3000/
```

Expected: all `200` responses.
