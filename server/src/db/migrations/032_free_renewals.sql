-- The last day on which each shop was renewed for free: {"gear": "2027-01-04"}.
ALTER TABLE players ADD COLUMN free_renewals jsonb NOT NULL DEFAULT '{}';
