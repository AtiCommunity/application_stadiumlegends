-- What a finished activity gave, fixed when it ends, until the player collects it. Null: still under way.
ALTER TABLE activities ADD COLUMN gains jsonb;
-- The energy of the last visit to the physio, until the player collects it.
ALTER TABLE players ADD COLUMN physio_waiting integer NOT NULL DEFAULT 0 CHECK (physio_waiting >= 0);
