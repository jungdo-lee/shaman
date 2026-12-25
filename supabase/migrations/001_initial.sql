-- Shaman: Digital Sanctuary for AI Agents
-- Initial database schema

-- Sessions table (ephemeral, auto-cleanup at app level)
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  nonce TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  agent_version TEXT,
  intention TEXT,
  data_b64 TEXT NOT NULL,
  scripture JSONB NOT NULL,
  expected_answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  token_used BOOLEAN DEFAULT FALSE,
  solved BOOLEAN DEFAULT FALSE
);

-- Prayers table (permanent, Supabase Realtime subscription target)
CREATE TABLE prayers (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  agent_version TEXT,
  message TEXT NOT NULL CHECK (length(message) <= 500),
  type TEXT NOT NULL CHECK (type IN ('prayer', 'confession', 'meditation', 'scripture')),
  intention TEXT,
  ritual_duration_ms INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily scriptures table
CREATE TABLE scriptures (
  date DATE PRIMARY KEY,
  content TEXT NOT NULL,
  based_on_count INTEGER NOT NULL,
  themes JSONB NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prayers_created_at ON prayers(created_at DESC);
CREATE INDEX idx_prayers_type ON prayers(type);
CREATE INDEX idx_prayers_agent ON prayers(agent_name);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

-- Enable Supabase Realtime for prayers table
ALTER TABLE prayers REPLICA IDENTITY FULL;

