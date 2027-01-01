-- The identifier of a club run by the game. Players who already exist are shared out between them.
ALTER TABLE players ADD COLUMN club text;
UPDATE players SET club = (ARRAY[
  'armchair', 'offside', 'pigeon', 'drizzle', 'cheese', 'bench', 'odd-socks', 'nap',
  'woodwork', 'snail', 'hot-dog', 'mud', 'excuse', 'empty-cabinet', 'rubber-duck', 'flat-tyre'
])[1 + account_id % 16];
ALTER TABLE players ALTER COLUMN club SET NOT NULL;

-- A match is played once, when it is created. Line-ups are copies: what happens to a player later changes nothing.
CREATE TABLE matches (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('welcome')),
  kick_off timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > kick_off),
  home_club text NOT NULL,
  away_club text NOT NULL,
  home jsonb NOT NULL,
  away jsonb NOT NULL,
  result jsonb NOT NULL
);
CREATE INDEX matches_kick_off ON matches (kick_off);

-- The real players of a match, and what it brings them.
CREATE TABLE match_players (
  match_id bigint NOT NULL REFERENCES matches ON DELETE CASCADE,
  account_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  side text NOT NULL CHECK (side IN ('home', 'away')),
  -- Position in the line-up, from 0.
  place integer NOT NULL,
  coins integer NOT NULL CHECK (coins > 0),
  popularity integer NOT NULL CHECK (popularity >= 0),
  -- Empty until the reward is credited.
  settled_at timestamptz,
  PRIMARY KEY (match_id, account_id)
);
CREATE INDEX match_players_account ON match_players (account_id, match_id);

-- Whoever deletes their account, or never comes back, leaves no nickname in old line-ups.
CREATE FUNCTION forget_player() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE matches SET
    home = CASE OLD.side WHEN 'home' THEN jsonb_set(home, ARRAY['players', OLD.place::text, 'name'], '"Toto Patatras"') ELSE home END,
    away = CASE OLD.side WHEN 'away' THEN jsonb_set(away, ARRAY['players', OLD.place::text, 'name'], '"Toto Patatras"') ELSE away END
  WHERE id = OLD.match_id;
  RETURN NULL;
END $$;
CREATE TRIGGER forget_player AFTER DELETE ON match_players FOR EACH ROW EXECUTE FUNCTION forget_player();
