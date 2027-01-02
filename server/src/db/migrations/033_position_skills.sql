-- Each position now has its own five skills. Whoever plays keeps the same numbers under their new names,
-- and finds in the other positions what the five old skills were worth there.
ALTER TABLE players
  ADD COLUMN long_shots integer NOT NULL DEFAULT 10,
  ADD COLUMN close_shots integer NOT NULL DEFAULT 10,
  ADD COLUMN clearances integer NOT NULL DEFAULT 10,
  ADD COLUMN dribbling integer NOT NULL DEFAULT 10,
  ADD COLUMN interceptions integer NOT NULL DEFAULT 10,
  ADD COLUMN heading integer NOT NULL DEFAULT 10,
  ADD COLUMN sprint integer NOT NULL DEFAULT 10;

-- `shooting`, `passing`, `tackling`, `reflexes` and `stamina` keep their name in the positions that still use them.
UPDATE players SET
  long_shots = shooting,
  close_shots = tackling,
  clearances = passing,
  heading = passing,
  sprint = reflexes,
  dribbling = CASE position WHEN 'defender' THEN shooting WHEN 'midfielder' THEN reflexes ELSE tackling END,
  interceptions = CASE position WHEN 'midfielder' THEN tackling ELSE reflexes END;

CREATE FUNCTION pg_temp.new_skill(place text, skill text) RETURNS text LANGUAGE sql AS $$
  SELECT coalesce(CASE place
    WHEN 'goalkeeper' THEN '{"shooting": "long_shots", "passing": "clearances", "tackling": "close_shots"}'::jsonb
    WHEN 'defender' THEN '{"shooting": "dribbling", "reflexes": "interceptions"}'
    WHEN 'midfielder' THEN '{"tackling": "interceptions", "reflexes": "dribbling"}'
    WHEN 'forward' THEN '{"passing": "heading", "tackling": "dribbling", "reflexes": "sprint"}'
  END ->> skill, skill)
$$;

-- The parts of points, what dishes cost next, the combo and the training going on follow their skill.
UPDATE players SET
  training_last = pg_temp.new_skill(position, training_last),
  skill_parts = (SELECT coalesce(jsonb_object_agg(pg_temp.new_skill(position, key), value), '{}') FROM jsonb_each(skill_parts)),
  eaten = (SELECT coalesce(jsonb_object_agg(pg_temp.new_skill(position, key), value), '{}') FROM jsonb_each(eaten));
UPDATE activities a SET subject = pg_temp.new_skill(position, subject)
  FROM players p WHERE p.account_id = a.account_id AND kind = 'training';
DROP FUNCTION pg_temp.new_skill(text, text);
