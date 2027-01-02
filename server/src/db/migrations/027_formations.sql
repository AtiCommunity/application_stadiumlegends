-- How the side of a club lines up. Clubs run by the game keep the usual formation.
ALTER TABLE clubs ADD COLUMN formation text NOT NULL DEFAULT '4-3-3';
