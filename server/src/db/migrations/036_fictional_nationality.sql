-- Where a fictional player comes from, for the ranking by nationality. Null until the places are arranged, as soon as the server starts.
ALTER TABLE fictional_players ADD COLUMN nationality text;
