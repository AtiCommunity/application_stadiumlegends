-- Every movement of a club's money. Nobody's name stays once their account is deleted.
CREATE TABLE club_ledger (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  club_id bigint NOT NULL REFERENCES clubs ON DELETE CASCADE,
  account_id bigint REFERENCES players ON DELETE SET NULL,
  amount integer NOT NULL CHECK (amount <> 0),
  reason text NOT NULL CHECK (reason IN ('donation', 'stadium', 'coach', 'manager')),
  created_at timestamptz NOT NULL
);
CREATE INDEX club_ledger_club ON club_ledger (club_id, id);
CREATE INDEX club_ledger_account ON club_ledger (account_id);

-- The place that the captains chose for a member, from 0. Empty: the line-up decides.
ALTER TABLE club_members ADD COLUMN place integer CHECK (place BETWEEN 0 AND 10);
CREATE UNIQUE INDEX one_member_per_place ON club_members (club_id, place);

-- What the coaches added to trainings, in hundredths of a point.
ALTER TABLE players ADD COLUMN training_extra integer NOT NULL DEFAULT 0 CHECK (training_extra BETWEEN 0 AND 99);
