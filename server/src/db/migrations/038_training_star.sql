-- How many trainings were finished on the day `energy_day`: the third one of a day brings a star.
ALTER TABLE players ADD COLUMN trainings_today integer NOT NULL DEFAULT 0 CHECK (trainings_today >= 0);
