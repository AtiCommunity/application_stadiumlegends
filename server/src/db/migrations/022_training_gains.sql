-- The part of the next point already earned in each skill, in thousandths: a skill without any is not there.
ALTER TABLE players ADD COLUMN skill_parts jsonb NOT NULL DEFAULT '{}';
ALTER TABLE players DROP COLUMN training_extra;

-- What a training will give, agreed at the start like its pay, in thousandths of a point.
ALTER TABLE activities ADD COLUMN points integer NOT NULL DEFAULT 0 CHECK (points >= 0);
UPDATE activities SET points = 1000 WHERE kind = 'training';
