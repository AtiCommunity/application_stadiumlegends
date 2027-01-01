-- Clubs, run by the game or by players. Those of the game have an identifier, whose name and crest are in the code.
CREATE TABLE clubs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game text,
  -- 1, or more for the reserve sides that open when every club is full.
  side integer NOT NULL DEFAULT 1 CHECK (side > 0),
  name text,
  name_key text CONSTRAINT one_club_per_name UNIQUE,
  crest jsonb,
  open boolean NOT NULL DEFAULT true,
  coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0),
  stadium integer NOT NULL DEFAULT 0 CHECK (stadium BETWEEN 0 AND 20),
  coach integer NOT NULL DEFAULT 0 CHECK (coach BETWEEN 0 AND 20),
  manager integer NOT NULL DEFAULT 0 CHECK (manager BETWEEN 0 AND 20),
  founded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (game, side),
  CHECK (CASE WHEN game IS NULL THEN num_nulls(name, name_key, crest) = 0 ELSE num_nonnulls(name, name_key, crest) = 0 END)
);
INSERT INTO clubs (game) SELECT unnest(ARRAY[
  'armchair', 'offside', 'pigeon', 'drizzle', 'cheese', 'bench', 'odd-socks', 'nap',
  'woodwork', 'snail', 'hot-dog', 'mud', 'excuse', 'empty-cabinet', 'rubber-duck', 'flat-tyre',
  'candle', 'cactus', 'traffic-cone', 'submarine', 'goat', 'hedgehog', 'kite', 'octopus',
  'gnome', 'iron', 'whistle', 'mole', 'boomerang', 'ladder', 'wheelbarrow', 'kettle',
  'scarf', 'anchor', 'noodles', 'moth', 'calculator', 'megaphone', 'toaster', 'balloon',
  'pancakes', 'plunger', 'glasses', 'bathtub', 'plaster', 'compass', 'magnet', 'parachute'
]);

-- Every player is always in one club. `hired`: the game put them there, they did not choose it.
CREATE TABLE club_members (
  account_id bigint PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  club_id bigint NOT NULL REFERENCES clubs,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('president', 'captain', 'member')),
  hired boolean NOT NULL,
  joined_at timestamptz NOT NULL,
  -- When they last left a club they had chosen.
  left_at timestamptz
);
CREATE INDEX club_members_club ON club_members (club_id);
CREATE UNIQUE INDEX one_president_per_club ON club_members (club_id) WHERE role = 'president';
INSERT INTO club_members (account_id, club_id, hired, joined_at)
  SELECT account_id, c.id, true, p.created_at FROM players p JOIN clubs c ON c.game = p.club;
ALTER TABLE players DROP COLUMN club, ADD COLUMN founded_club boolean NOT NULL DEFAULT false;

-- Who asks to join a closed club.
CREATE TABLE club_requests (
  club_id bigint NOT NULL REFERENCES clubs ON DELETE CASCADE,
  account_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  asked_at timestamptz NOT NULL,
  PRIMARY KEY (club_id, account_id)
);
CREATE INDEX club_requests_account ON club_requests (account_id);

-- However someone leaves a club run by players, it has a new president at once, or disappears with its last member.
CREATE FUNCTION succeed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM clubs WHERE id = OLD.club_id AND game IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM club_members WHERE club_id = OLD.club_id) THEN
    DELETE FROM clubs WHERE id = OLD.club_id;
  ELSIF OLD.role = 'president' THEN
    UPDATE club_members SET role = 'president' WHERE account_id = (
      SELECT account_id FROM club_members WHERE club_id = OLD.club_id ORDER BY role = 'captain' DESC, joined_at, account_id LIMIT 1);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER succeed_moved AFTER UPDATE OF club_id ON club_members FOR EACH ROW WHEN (OLD.club_id <> NEW.club_id) EXECUTE FUNCTION succeed();
CREATE TRIGGER succeed_gone AFTER DELETE ON club_members FOR EACH ROW EXECUTE FUNCTION succeed();

-- A match keeps its own copy of what identifies each club.
ALTER TABLE matches
  ALTER COLUMN home_club TYPE jsonb USING jsonb_build_object('game', home_club, 'side', 1, 'name', NULL, 'crest', NULL),
  ALTER COLUMN away_club TYPE jsonb USING jsonb_build_object('game', away_club, 'side', 1, 'name', NULL, 'crest', NULL);
