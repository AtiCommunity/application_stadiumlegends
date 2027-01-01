ALTER TABLE players
  -- The last game day whose reward was given, and how many days in a row it ended, from 1 to 7.
  ADD COLUMN visit_day text NOT NULL DEFAULT '',
  ADD COLUMN visit_streak integer NOT NULL DEFAULT 0 CHECK (visit_streak BETWEEN 0 AND 7);
