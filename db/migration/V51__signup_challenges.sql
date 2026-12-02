-- Pending credentials belong to one browser's signup challenge, never a shared user row.
-- Additive rollout: deploy this migration before code. Old pending signups must restart signup.
-- Rollback: roll back application code first; drop signup_challenges only after pending codes expire.
CREATE TABLE signup_challenges (
  id uuid PRIMARY KEY,
  email varchar(255) NOT NULL CHECK (email = lower(btrim(email))),
  name varchar(255) NOT NULL,
  password_hash varchar(255) NOT NULL,
  code varchar(6) NOT NULL CHECK (code ~ '^[0-9]{6}$'),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_signup_challenges_expiry ON signup_challenges(expires_at);
ALTER TABLE signup_challenges ENABLE ROW LEVEL SECURITY;
-- No public policies: only the server may read pending credentials and verification codes.
