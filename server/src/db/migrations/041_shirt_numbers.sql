ALTER TABLE club_members ADD COLUMN number smallint CHECK (number BETWEEN 1 AND 99);
CREATE UNIQUE INDEX one_member_per_number ON club_members (club_id, number);

-- The number on the shirt, unique in the club. In order of preference: those of the position, in the 4-3-3, then the lowest free one from 12 on, then any.
CREATE FUNCTION free_number(club bigint, played text) RETURNS smallint LANGUAGE sql AS $$
  SELECT n::smallint FROM generate_series(1, 99) AS n
  WHERE NOT EXISTS (SELECT 1 FROM club_members WHERE club_id = club AND number = n)
  ORDER BY CASE
    WHEN n = ANY (CASE played WHEN 'goalkeeper' THEN ARRAY[1] WHEN 'defender' THEN ARRAY[2, 3, 4, 5] WHEN 'midfielder' THEN ARRAY[6, 7, 8] ELSE ARRAY[9, 10, 11] END) THEN 0
    WHEN n > 11 THEN 1
    ELSE 2 END, n
  LIMIT 1
$$;

-- Those who have been there longest choose first.
DO $$
DECLARE member record;
BEGIN
  FOR member IN SELECT account_id, club_id, position FROM club_members JOIN players USING (account_id) ORDER BY club_id, joined_at, account_id LOOP
    UPDATE club_members SET number = free_number(member.club_id, member.position) WHERE account_id = member.account_id;
  END LOOP;
END $$;
ALTER TABLE club_members ALTER COLUMN number SET NOT NULL;

-- Whoever enters a club finds a shirt there, however they come.
CREATE FUNCTION give_shirt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.number := free_number(NEW.club_id, (SELECT position FROM players WHERE account_id = NEW.account_id));
  RETURN NEW;
END $$;
CREATE TRIGGER give_shirt_hired BEFORE INSERT ON club_members FOR EACH ROW EXECUTE FUNCTION give_shirt();
CREATE TRIGGER give_shirt_moved BEFORE UPDATE OF club_id ON club_members FOR EACH ROW WHEN (OLD.club_id <> NEW.club_id) EXECUTE FUNCTION give_shirt();
