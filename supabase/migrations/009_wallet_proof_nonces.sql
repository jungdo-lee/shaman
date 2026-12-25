-- Prevent wallet proof nonce replay within the accepted clock-skew window.

CREATE TABLE IF NOT EXISTS wallet_proof_nonces (
  replay_key TEXT PRIMARY KEY,
  agent_name TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  nonce TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_proof_nonces_created_at
  ON wallet_proof_nonces(created_at);
