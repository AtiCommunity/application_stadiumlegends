-- The defaults only serve the players who already exist: the server gives new ones their starting values.
ALTER TABLE players
  ADD COLUMN shooting integer NOT NULL DEFAULT 10,
  ADD COLUMN passing integer NOT NULL DEFAULT 10,
  ADD COLUMN tackling integer NOT NULL DEFAULT 10,
  ADD COLUMN reflexes integer NOT NULL DEFAULT 10,
  ADD COLUMN stamina integer NOT NULL DEFAULT 10,
  -- 20 times the displayed talent, kept up to date for the rankings.
  ADD COLUMN talent_points integer NOT NULL DEFAULT 1000,
  ADD COLUMN popularity integer NOT NULL DEFAULT 0 CHECK (popularity >= 0),
  ADD COLUMN coins integer NOT NULL DEFAULT 100 CHECK (coins >= 0),
  ADD COLUMN stars integer NOT NULL DEFAULT 0 CHECK (stars >= 0),
  -- Energy left on a given game day: on any other day it is whole again.
  ADD COLUMN energy integer NOT NULL DEFAULT 100 CHECK (energy >= 0),
  ADD COLUMN energy_day text NOT NULL DEFAULT '',
  -- Grows each time a job starts: the offers are drawn from it.
  ADD COLUMN job_draw integer NOT NULL DEFAULT 0;

ALTER TABLE players
  ALTER COLUMN shooting DROP DEFAULT,
  ALTER COLUMN passing DROP DEFAULT,
  ALTER COLUMN tackling DROP DEFAULT,
  ALTER COLUMN reflexes DROP DEFAULT,
  ALTER COLUMN stamina DROP DEFAULT,
  ALTER COLUMN talent_points DROP DEFAULT,
  ALTER COLUMN coins DROP DEFAULT,
  ALTER COLUMN energy DROP DEFAULT,
  ALTER COLUMN energy_day DROP DEFAULT;

-- What a player is doing. One thing at a time.
CREATE TABLE activities (
  account_id bigint PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('job', 'training')),
  -- The job, or the skill trained.
  subject text NOT NULL,
  -- Pay agreed at the start. Zero for a training.
  coins integer NOT NULL CHECK (coins >= 0),
  started_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL
);

-- Every movement of coins and stars, written with its effect.
CREATE TABLE ledger (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  currency text NOT NULL CHECK (currency IN ('coins', 'stars')),
  amount integer NOT NULL CHECK (amount <> 0),
  reason text NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE INDEX ledger_account ON ledger (account_id, id);
INSERT INTO ledger (account_id, currency, amount, reason, created_at)
  SELECT account_id, 'coins', coins, 'start', created_at FROM players;
