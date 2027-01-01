-- Names that players found unacceptable, read from the server.
CREATE TABLE reports (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('player', 'club')),
  -- The account of the player, or the club. May be gone since.
  target_id bigint NOT NULL,
  -- As it was when reported.
  name text NOT NULL,
  reason text NOT NULL CHECK (reason IN ('offensive', 'real', 'pretends')),
  reporter_id bigint REFERENCES players ON DELETE SET NULL,
  created_at timestamptz NOT NULL,
  -- Once someone has read it.
  closed_at timestamptz,
  -- Whether a message told about it.
  mailed boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX one_open_report ON reports (reporter_id, kind, target_id) WHERE closed_at IS NULL;
CREATE INDEX reports_by_reporter ON reports (reporter_id, created_at);
