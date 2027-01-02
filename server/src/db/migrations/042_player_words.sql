-- What a player says about themselves, for everybody to read.
ALTER TABLE players ADD COLUMN words text;
-- As they were when the player was reported: they can be changed since.
ALTER TABLE reports ADD COLUMN words text;
