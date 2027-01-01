-- The places of every league. A place keeps its points whoever holds it: a new club takes over those of the former one.
CREATE TABLE league_places (
  level integer NOT NULL CHECK (level > 0),
  division integer NOT NULL CHECK (division > 0),
  slot integer NOT NULL CHECK (slot BETWEEN 0 AND 15),
  club_id bigint REFERENCES clubs ON DELETE SET NULL,
  played integer NOT NULL DEFAULT 0,
  won integer NOT NULL DEFAULT 0,
  drawn integer NOT NULL DEFAULT 0,
  lost integer NOT NULL DEFAULT 0,
  scored integer NOT NULL DEFAULT 0,
  conceded integer NOT NULL DEFAULT 0,
  points integer NOT NULL GENERATED ALWAYS AS (won * 3 + drawn) STORED,
  CONSTRAINT one_place_per_club UNIQUE (club_id),
  -- Checked at the end of each statement: clubs that go up and down exchange their places in one.
  PRIMARY KEY (level, division, slot) DEFERRABLE
);
-- The 48 clubs of the game: one league, and two below it. Those of the players get a place when the server starts.
INSERT INTO league_places (level, division, slot, club_id)
  SELECT CASE WHEN n < 16 THEN 1 ELSE 2 END, CASE WHEN n < 32 THEN 1 ELSE 2 END, n % 16, id
  FROM (SELECT id, row_number() OVER (ORDER BY id) - 1 AS n FROM clubs WHERE game IS NOT NULL AND side = 1) first WHERE n < 48;

-- The eleven of each club run by the game, in the order of the formation. Real members take their places in matches.
CREATE TABLE fictional_players (
  club_id bigint NOT NULL REFERENCES clubs ON DELETE CASCADE,
  place integer NOT NULL CHECK (place BETWEEN 0 AND 10),
  name text NOT NULL,
  -- From 0, among the weakest of their level, to 1, among the best.
  form real NOT NULL CHECK (form BETWEEN 0 AND 1),
  PRIMARY KEY (club_id, place)
);
