CREATE TABLE IF NOT EXISTS tradebot_accounts (
  email TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tradebot_desk_states (
  owner_key TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tradebot_admin_states (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE tradebot_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tradebot_desk_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE tradebot_admin_states ENABLE ROW LEVEL SECURITY;
