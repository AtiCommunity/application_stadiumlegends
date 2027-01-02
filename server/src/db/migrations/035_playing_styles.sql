-- How a player passes and tackles. Not "passing" and "tackling", which are skills.
ALTER TABLE players
  ADD COLUMN passing_style text NOT NULL DEFAULT 'mixed',
  ADD COLUMN tackling_style text NOT NULL DEFAULT 'normal';
