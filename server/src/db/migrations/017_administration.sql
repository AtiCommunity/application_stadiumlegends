-- Until then, the player can neither play nor be active for the others.
ALTER TABLE accounts ADD COLUMN suspended_until timestamptz;

-- What was decided from the server, with admin.ts. Names are copies: they outlive what they name.
CREATE TABLE admin_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL,
  command text NOT NULL,
  target text NOT NULL,
  detail text
);
