-- What a season brought to each player, paid at their next visit.
-- The account is not a foreign key: checking it would make the end of a season wait for players who are acting.
CREATE TABLE trophies (
  account_id bigint NOT NULL,
  season_id bigint NOT NULL REFERENCES seasons ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('arrivals', 'podium', 'promoted', 'champion')),
  -- Among the players. Null for what the club won.
  rank integer CHECK (rank > 0),
  -- A copy, as in season_results.
  club jsonb,
  stars integer NOT NULL CHECK (stars > 0),
  paid_at timestamptz,
  PRIMARY KEY (account_id, season_id, kind)
);

CREATE FUNCTION forget_trophies() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM trophies WHERE account_id = OLD.account_id;
  RETURN NULL;
END $$;
CREATE TRIGGER trophies_forgotten AFTER DELETE ON players FOR EACH ROW EXECUTE FUNCTION forget_trophies();
