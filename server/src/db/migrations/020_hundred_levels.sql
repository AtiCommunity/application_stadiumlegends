-- Upgrades go up to level 100, with a quarter of the former bonus for each level: clubs keep the bonus they paid for.
ALTER TABLE clubs
  DROP CONSTRAINT clubs_stadium_check,
  DROP CONSTRAINT clubs_coach_check,
  DROP CONSTRAINT clubs_manager_check;
UPDATE clubs SET stadium = stadium * 4, coach = coach * 4, manager = manager * 4;
ALTER TABLE clubs
  ADD CONSTRAINT clubs_stadium_check CHECK (stadium BETWEEN 0 AND 100),
  ADD CONSTRAINT clubs_coach_check CHECK (coach BETWEEN 0 AND 100),
  ADD CONSTRAINT clubs_manager_check CHECK (manager BETWEEN 0 AND 100);

-- A level of the coach is now worth half a hundredth of a point: the rest is counted in thousandths.
ALTER TABLE players DROP CONSTRAINT players_training_extra_check;
UPDATE players SET training_extra = training_extra * 10;
ALTER TABLE players ADD CONSTRAINT players_training_extra_check CHECK (training_extra BETWEEN 0 AND 999);
