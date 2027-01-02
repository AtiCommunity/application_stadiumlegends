-- The star that the training under way was offered with.
ALTER TABLE activities ADD COLUMN stars integer NOT NULL DEFAULT 0 CHECK (stars >= 0);
