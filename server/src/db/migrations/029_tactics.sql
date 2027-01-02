-- How a club plays. Clubs run by the game stay balanced.
ALTER TABLE clubs ADD COLUMN tactic text NOT NULL DEFAULT 'balanced';
