-- A permanent account has a confirmed address and a password; a guest has neither.
ALTER TABLE accounts
  ADD COLUMN email text CONSTRAINT one_account_per_email UNIQUE CHECK (email = lower(email)),
  ADD COLUMN password_hash text,
  ADD CONSTRAINT email_with_password CHECK ((email IS NULL) = (password_hash IS NULL));

-- Links sent by e-mail. Only their fingerprint is kept. The address and the password of a sign-up
-- wait here: nobody can hold an address they have not confirmed.
CREATE TABLE tokens (
  token_hash bytea PRIMARY KEY,
  account_id bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('confirm', 'reset')),
  email text,
  password_hash text,
  expires_at timestamptz NOT NULL,
  CHECK (kind = 'reset' OR (email IS NOT NULL AND password_hash IS NOT NULL))
);
CREATE INDEX tokens_account ON tokens (account_id);
CREATE INDEX tokens_expiry ON tokens (expires_at);
