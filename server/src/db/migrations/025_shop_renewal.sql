-- The shop changes every ten hours instead of every day: its items stay until then.
ALTER TABLE players DROP COLUMN shop_day;
ALTER TABLE players ADD COLUMN shop_until timestamptz NOT NULL DEFAULT to_timestamp(0);
