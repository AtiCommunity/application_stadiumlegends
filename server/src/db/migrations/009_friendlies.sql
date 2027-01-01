ALTER TABLE matches DROP CONSTRAINT matches_kind_check, ADD CONSTRAINT matches_kind_check CHECK (kind IN ('welcome', 'friendly'));

-- Written with the matches of a kick-off: two servers, or a restart, cannot play it twice.
CREATE TABLE kick_offs (at timestamptz PRIMARY KEY);
