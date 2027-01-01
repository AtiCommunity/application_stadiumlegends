-- Visits to the physio on `energy_day`: on any other day there were none.
ALTER TABLE players ADD COLUMN physio_visits integer NOT NULL DEFAULT 0 CHECK (physio_visits >= 0);
