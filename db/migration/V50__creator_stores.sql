-- Independent creator storefronts. Existing roles, DM automations and connections are untouched.
CREATE TABLE creator_stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id bigint NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  slug varchar(30) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  draft jsonb NOT NULL CHECK (jsonb_typeof(draft) = 'object'),
  published_document jsonb CHECK (published_document IS NULL OR jsonb_typeof(published_document) = 'object'),
  published boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT published OR published_document IS NOT NULL)
);
CREATE TABLE store_visits (
  id bigserial PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES creator_stores(id) ON DELETE CASCADE,
  visit_id uuid NOT NULL,
  referrer varchar(255) NOT NULL DEFAULT 'Direct',
  device varchar(10) NOT NULL CHECK (device IN ('mobile','tablet','desktop')),
  visited_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, visit_id)
);
CREATE INDEX idx_store_visits_date ON store_visits(store_id, visited_at);
CREATE TABLE store_clicks (
  id bigserial PRIMARY KEY,
  store_id uuid NOT NULL,
  visit_id uuid NOT NULL,
  item_id uuid NOT NULL,
  item_title varchar(120) NOT NULL,
  clicked_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (store_id, visit_id) REFERENCES store_visits(store_id, visit_id) ON DELETE CASCADE,
  UNIQUE (store_id, visit_id, item_id)
);
CREATE INDEX idx_store_clicks_date ON store_clicks(store_id, clicked_at);
ALTER TABLE creator_stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_clicks ENABLE ROW LEVEL SECURITY;
-- No public PostgREST policies. All reads/writes go through the server's ownership checks.
