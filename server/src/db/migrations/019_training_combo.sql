-- How many trainings have started in a row, without a job in between.
ALTER TABLE players ADD COLUMN training_combo integer NOT NULL DEFAULT 0;
