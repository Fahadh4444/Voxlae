-- First-party milestone measurement. No content, destinations, IP addresses or device IDs.
CREATE TABLE creator_activation_config (
  id smallint PRIMARY KEY CHECK (id = 1),
  started_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO creator_activation_config (id) VALUES (1);
CREATE TABLE creator_activation_events (
  user_id bigint NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  event varchar(40) NOT NULL CHECK (event IN (
    'account_verified', 'setup_completed', 'store_created', 'store_published',
    'store_link_copied', 'instagram_connected', 'automation_enabled'
  )),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event)
);
CREATE INDEX idx_creator_activation_events_date ON creator_activation_events (occurred_at);
ALTER TABLE creator_activation_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_activation_events ENABLE ROW LEVEL SECURITY;
-- No public PostgREST policies; aggregation requires server admin authorization.
