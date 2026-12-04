-- Creators can change their Store address (slug) once every 14 days.
-- The old address keeps redirecting to the new one for 30 days and nobody else can claim it
-- during that time, so links already shared in bios and posts keep working.

ALTER TABLE creator_stores ADD COLUMN slug_changed_at timestamptz;

CREATE TABLE store_slug_redirects (
  old_slug varchar(30) PRIMARY KEY CHECK (old_slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  store_id uuid NOT NULL REFERENCES creator_stores(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_slug_redirects_store_id_idx ON store_slug_redirects (store_id);

ALTER TABLE store_slug_redirects ENABLE ROW LEVEL SECURITY;
-- No public PostgREST policies. All reads/writes go through the server's ownership checks.
