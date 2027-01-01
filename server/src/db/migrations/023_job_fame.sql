-- The popularity agreed at the start of a job. Zero for a training.
ALTER TABLE activities ADD COLUMN popularity integer NOT NULL DEFAULT 0 CHECK (popularity >= 0);
