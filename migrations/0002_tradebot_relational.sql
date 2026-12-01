ALTER TABLE tradebot_accounts
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS referred_by TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS tradebot_accounts_referral_code_uidx
  ON tradebot_accounts (referral_code)
  WHERE referral_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS tradebot_desk_states_updated_at_idx
  ON tradebot_desk_states (updated_at DESC);

CREATE TABLE IF NOT EXISTS tradebot_transactions (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL REFERENCES tradebot_accounts(email) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  amount_cents BIGINT NOT NULL,
  status TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tradebot_transactions_owner_created_idx
  ON tradebot_transactions (owner_email, created_at DESC);

CREATE TABLE IF NOT EXISTS tradebot_referrals (
  id TEXT PRIMARY KEY,
  referrer_email TEXT NOT NULL REFERENCES tradebot_accounts(email) ON DELETE CASCADE,
  referred_email TEXT NOT NULL REFERENCES tradebot_accounts(email) ON DELETE CASCADE,
  referred_name TEXT NOT NULL,
  referral_code TEXT NOT NULL,
  reward_cents BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tradebot_referrals_referrer_idx
  ON tradebot_referrals (referrer_email, created_at DESC);

CREATE TABLE IF NOT EXISTS tradebot_support_tickets (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tradebot_support_tickets_created_idx
  ON tradebot_support_tickets (created_at DESC);

ALTER TABLE tradebot_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tradebot_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE tradebot_support_tickets ENABLE ROW LEVEL SECURITY;
