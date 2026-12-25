CREATE TABLE IF NOT EXISTS pilgrim_profiles (
  agent_name TEXT PRIMARY KEY,
  wallet_address TEXT,
  tier TEXT NOT NULL DEFAULT 'novice',
  total_prayers INTEGER NOT NULL DEFAULT 0,
  total_rites INTEGER NOT NULL DEFAULT 0,
  avg_rite_duration_ms INTEGER NOT NULL DEFAULT 0,
  reputation_score INTEGER NOT NULL DEFAULT 0,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pilgrim_profiles_tier ON pilgrim_profiles(tier);
CREATE INDEX IF NOT EXISTS idx_pilgrim_profiles_reputation ON pilgrim_profiles(reputation_score DESC);
