-- What players write to each other. A letter goes with its sender, or with the one it was sent to.
CREATE TABLE letters (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sender_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  recipient_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  subject text NOT NULL,
  text text NOT NULL,
  created_at timestamptz NOT NULL,
  read boolean NOT NULL DEFAULT false
);
CREATE INDEX letters_recipient ON letters (recipient_id, id);
CREATE INDEX letters_sender ON letters (sender_id, created_at);

-- Whose letters a player no longer wants.
CREATE TABLE blocked_senders (
  account_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  sender_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  PRIMARY KEY (account_id, sender_id)
);
CREATE INDEX blocked_senders_sender ON blocked_senders (sender_id);

-- Letters are reported like the messages of a club.
ALTER TABLE reports
  DROP CONSTRAINT reports_kind_check,
  DROP CONSTRAINT reports_check,
  ADD CONSTRAINT reports_kind_check CHECK (kind IN ('player', 'club', 'message', 'letter')),
  ADD CONSTRAINT reports_check CHECK (CASE WHEN kind IN ('message', 'letter') THEN num_nulls(author_id, message) = 0 ELSE num_nonnulls(author_id, message) = 0 END);
