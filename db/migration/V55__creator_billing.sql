-- Voxlae Creator subscriptions, billed through Razorpay Subscriptions.
-- Every creator gets a 14-day trial counted from sign-up, or from this rollout for older accounts.
-- Payments made to Voxlae are kept when an account is deleted (user_id is cleared), because they are
-- financial records. No card, UPI or bank details are stored here; Razorpay holds those.

CREATE TABLE creator_billing_config (
  id smallint PRIMARY KEY CHECK (id = 1),
  started_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO creator_billing_config (id) VALUES (1);

CREATE TABLE creator_subscriptions (
  user_id bigint PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
  plan varchar(10) NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  -- Razorpay subscription states. One row per creator: a new checkout replaces an unpaid one.
  status varchar(20) NOT NULL CHECK (status IN (
    'created', 'authenticated', 'active', 'pending', 'halted', 'cancelled', 'completed', 'expired', 'paused'
  )),
  provider_subscription_id varchar(40) NOT NULL UNIQUE,
  paid_until timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE creator_billing_payments (
  provider_payment_id varchar(40) PRIMARY KEY,
  user_id bigint REFERENCES users(user_id) ON DELETE SET NULL,
  provider_subscription_id varchar(40) NOT NULL,
  plan varchar(10) NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  amount integer NOT NULL CHECK (amount >= 0),
  currency char(3) NOT NULL,
  paid_at timestamptz NOT NULL
);
CREATE INDEX creator_billing_payments_user_idx ON creator_billing_payments (user_id, paid_at DESC);

-- Each Razorpay webhook event is applied once.
CREATE TABLE creator_billing_events (
  event_id varchar(60) PRIMARY KEY,
  event varchar(60) NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE creator_billing_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_billing_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_billing_events ENABLE ROW LEVEL SECURITY;
-- No public PostgREST policies. All reads and writes go through the server.
