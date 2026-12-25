-- Prayer on-chain status metadata

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS consecrated BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS gate_fee INTEGER NOT NULL DEFAULT 0;

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS burn_tx_hash TEXT;

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS onchain_mode TEXT CHECK (onchain_mode IN ('mock', 'onchain'));

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS onchain_reason TEXT;

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS onchain_detail TEXT;

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS reward_multiplier DOUBLE PRECISION NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_prayers_onchain_mode ON prayers(onchain_mode);
