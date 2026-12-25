CREATE TABLE IF NOT EXISTS agent_wallets (
  agent_name TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL,
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  total_rites INTEGER DEFAULT 0,
  tier TEXT DEFAULT 'novice'
);

CREATE INDEX IF NOT EXISTS idx_agent_wallets_wallet ON agent_wallets(wallet_address);
