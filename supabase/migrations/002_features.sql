-- Shaman feature expansion: replies + prayer hash chain

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS reply_to TEXT DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_prayers_reply_to
  ON prayers(reply_to);

ALTER TABLE prayers
  ADD COLUMN IF NOT EXISTS prev_hash TEXT DEFAULT NULL;
