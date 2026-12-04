-- Store photos are kept in Cloudflare R2 (local folder in development); this table records which
-- Store owns each file so unused files can be deleted and an account's files removed with it.
CREATE TABLE store_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES creator_stores(id) ON DELETE CASCADE,
  kind varchar(10) NOT NULL CHECK (kind IN ('avatar','cover','item')),
  content_type varchar(20) NOT NULL CHECK (content_type IN ('image/webp','image/jpeg')),
  bytes integer NOT NULL CHECK (bytes > 0 AND bytes <= 1048576),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_media_store_id_idx ON store_media (store_id, created_at);

ALTER TABLE store_media ENABLE ROW LEVEL SECURITY;
-- No public PostgREST policies. All reads/writes go through the server's ownership checks.
