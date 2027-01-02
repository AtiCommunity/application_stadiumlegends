-- Like the original, the last levels of the upgrades also cost stars, which the members give.
ALTER TABLE clubs ADD COLUMN stars integer NOT NULL DEFAULT 0 CHECK (stars >= 0);
ALTER TABLE club_ledger ADD COLUMN currency text NOT NULL DEFAULT 'coins' CHECK (currency IN ('coins', 'stars'));
