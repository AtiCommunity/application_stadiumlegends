-- What the members of a club write to each other. It goes with its author, or with the club.
CREATE TABLE club_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  club_id bigint NOT NULL REFERENCES clubs ON DELETE CASCADE,
  account_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  text text NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE INDEX club_messages_club ON club_messages (club_id, id);
CREATE INDEX club_messages_account ON club_messages (account_id, created_at);
