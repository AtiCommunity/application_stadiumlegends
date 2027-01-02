-- Messages of a club chat are reported too. `target_id` is then the message, and `name` its author.
ALTER TABLE reports DROP CONSTRAINT reports_kind_check, ADD CONSTRAINT reports_kind_check CHECK (kind IN ('player', 'club', 'message'));
ALTER TABLE reports
  -- The account of the author. May be gone since.
  ADD COLUMN author_id bigint,
  -- As it was when reported: its author can remove it from the chat.
  ADD COLUMN message text,
  ADD CHECK (CASE WHEN kind = 'message' THEN num_nulls(author_id, message) = 0 ELSE num_nonnulls(author_id, message) = 0 END);
