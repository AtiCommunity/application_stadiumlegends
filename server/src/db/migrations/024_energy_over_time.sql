-- Energy comes back all the time: it was worth this much at that time. It has a fraction.
ALTER TABLE players ALTER COLUMN energy TYPE double precision;
ALTER TABLE players ADD COLUMN energy_at timestamptz NOT NULL DEFAULT now();
-- One last whole day under the former rule.
UPDATE players SET energy = 100;
