-- Grows each time a training starts: the three trainings offered are drawn from it.
ALTER TABLE players ADD COLUMN training_draw integer NOT NULL DEFAULT 0;
