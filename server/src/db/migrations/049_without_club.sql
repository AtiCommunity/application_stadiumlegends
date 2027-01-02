-- A player may belong to no club. Their row stays: it says since when, and when they may choose a club again.
-- `hired` then means the same as before: nothing that they chose keeps them.
ALTER TABLE club_members
  ALTER COLUMN club_id DROP NOT NULL,
  ALTER COLUMN number DROP NOT NULL,
  ADD CONSTRAINT nothing_without_club CHECK (
    CASE WHEN club_id IS NULL THEN number IS NULL AND place IS NULL AND role = 'member' AND hired AND NOT tailor ELSE number IS NOT NULL END);

CREATE OR REPLACE FUNCTION give_shirt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.number := CASE WHEN NEW.club_id IS NOT NULL THEN free_number(NEW.club_id, (SELECT position FROM players WHERE account_id = NEW.account_id)) END;
  RETURN NEW;
END $$;

-- `<>` says nothing of someone who comes from no club, or goes to none.
DROP TRIGGER give_shirt_moved ON club_members;
CREATE TRIGGER give_shirt_moved BEFORE UPDATE OF club_id ON club_members FOR EACH ROW WHEN (OLD.club_id IS DISTINCT FROM NEW.club_id) EXECUTE FUNCTION give_shirt();
DROP TRIGGER succeed_moved ON club_members;
CREATE TRIGGER succeed_moved AFTER UPDATE OF club_id ON club_members FOR EACH ROW WHEN (OLD.club_id IS DISTINCT FROM NEW.club_id) EXECUTE FUNCTION succeed();
