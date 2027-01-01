-- A guest is an account without anything to sign in with: only the browser's session leads to it.
CREATE TABLE accounts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL
);
CREATE INDEX accounts_last_seen ON accounts (last_seen_at);

-- Only the fingerprint of a session is kept: reading this table opens no account.
CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY,
  account_id bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
  created_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL
);
CREATE INDEX sessions_account ON sessions (account_id);
CREATE INDEX sessions_last_seen ON sessions (last_seen_at);

CREATE TABLE players (
  account_id bigint CONSTRAINT one_player_per_account PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
  nickname text NOT NULL,
  -- The nickname without case, accents nor separators.
  nickname_key text NOT NULL CONSTRAINT one_owner_per_nickname UNIQUE,
  position text NOT NULL CHECK (position IN ('goalkeeper', 'defender', 'midfielder', 'forward')),
  look jsonb NOT NULL,
  created_at timestamptz NOT NULL
);
