-- What the players of a club wear. Null: the colours of its crest. Clubs run by the game have nothing else.
ALTER TABLE clubs ADD COLUMN shirt jsonb CHECK (game IS NULL OR shirt IS NULL);
-- Members who may change it, besides the president.
ALTER TABLE club_members ADD COLUMN tailor boolean NOT NULL DEFAULT false;
