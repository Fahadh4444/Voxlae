-- Changeable links: voxlae.com/r/CODE redirects to a destination its owner can edit at any time.
-- Codes get printed (QR codes on clothing, packaging), so a used code is never given to anyone else:
-- deleting a link or its owner's account clears the content but keeps the code as an empty row.
CREATE TABLE short_links (
  code varchar(6) PRIMARY KEY CHECK (code ~ '^[2-9A-HJ-NP-Z]{6}$'),
  user_id bigint REFERENCES users(user_id) ON DELETE SET NULL,
  label varchar(60) NOT NULL DEFAULT '',
  destination varchar(2000),
  status varchar(10) NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','blocked','deleted')),
  scans bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status = 'deleted' OR destination IS NOT NULL)
);
CREATE INDEX short_links_user_id_idx ON short_links (user_id, created_at);

-- Anyone can report a link. No reporter details are kept.
CREATE TABLE short_link_reports (
  id bigserial PRIMARY KEY,
  code varchar(6) NOT NULL REFERENCES short_links(code) ON DELETE CASCADE,
  reason varchar(20) NOT NULL CHECK (reason IN ('scam','harmful','adult','other')),
  details varchar(500) NOT NULL DEFAULT '',
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX short_link_reports_open_idx ON short_link_reports (code) WHERE resolved_at IS NULL;

ALTER TABLE short_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE short_link_reports ENABLE ROW LEVEL SECURITY;
-- No public PostgREST policies. All reads/writes go through the server's ownership checks.
