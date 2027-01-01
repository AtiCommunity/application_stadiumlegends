CREATE TABLE seasons (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- A Monday, at 04:00 in Paris.
  starts_on date NOT NULL,
  -- How many rounds have kicked off. A missed kick-off only delays the next one.
  rounds integer NOT NULL DEFAULT 0 CHECK (rounds >= 0),
  ended_at timestamptz
);
CREATE UNIQUE INDEX one_current_season ON seasons ((true)) WHERE ended_at IS NULL;

-- The final tables. The club is a copy: it may close later.
CREATE TABLE season_results (
  season_id bigint NOT NULL REFERENCES seasons ON DELETE CASCADE,
  level integer NOT NULL,
  division integer NOT NULL,
  rank integer NOT NULL,
  club_id bigint REFERENCES clubs ON DELETE SET NULL,
  club jsonb NOT NULL,
  won integer NOT NULL,
  drawn integer NOT NULL,
  lost integer NOT NULL,
  scored integer NOT NULL,
  conceded integer NOT NULL,
  PRIMARY KEY (season_id, level, division, rank)
);
CREATE INDEX season_results_club ON season_results (club_id);

-- A league match counts for two places, whoever holds them at the end: once, when it is over.
ALTER TABLE matches
  DROP CONSTRAINT matches_kind_check,
  ADD CONSTRAINT matches_kind_check CHECK (kind IN ('welcome', 'friendly', 'league')),
  ADD COLUMN level integer,
  ADD COLUMN division integer,
  ADD COLUMN round integer,
  ADD COLUMN home_slot integer,
  ADD COLUMN away_slot integer,
  ADD COLUMN counted boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT matches_league_check CHECK (num_nonnulls(level, division, round, home_slot, away_slot) = CASE kind WHEN 'league' THEN 5 ELSE 0 END);
CREATE INDEX matches_to_count ON matches (ends_at) WHERE kind = 'league' AND NOT counted;
