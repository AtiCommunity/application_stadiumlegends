-- What a fictional player is worth in the ranking, renewed every day. Null until the first time.
ALTER TABLE fictional_players ADD COLUMN talent_points integer CHECK (talent_points >= 0);

-- The rank of each player when the day started. Empty for those who were not ranked.
CREATE TABLE daily_ranks (
  account_id bigint PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  rank integer NOT NULL CHECK (rank > 0)
);
-- Written with what a new day changes: two servers, or a restart, cannot do it twice.
CREATE TABLE game_days (day date PRIMARY KEY);
