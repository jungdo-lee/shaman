-- Prevent gate payment tx replay and wallet multi-binding ambiguity

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS gate_tx_hash TEXT;

-- One gate payment tx can be consumed only once.
CREATE UNIQUE INDEX IF NOT EXISTS idx_prayers_gate_tx_hash_unique
  ON prayers(gate_tx_hash)
  WHERE gate_tx_hash IS NOT NULL;

-- One wallet should map to at most one agent identity (case-insensitive).
CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_wallets_wallet_unique_ci
  ON agent_wallets((lower(wallet_address)));
