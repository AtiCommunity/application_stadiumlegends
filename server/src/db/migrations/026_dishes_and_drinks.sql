-- Dishes give points for good, drinks help for a day. What the snack bar sells changes like the shop.
ALTER TABLE players
  DROP COLUMN food,
  DROP COLUMN food_until,
  -- The one under way of each kind: {"match": {"id": "triple-coffee", "until": "2027-01-05T12:00:00.000Z"}}.
  ADD COLUMN drinks jsonb NOT NULL DEFAULT '{}',
  -- The points bought so far in each skill: the next ones cost more.
  ADD COLUMN eaten jsonb NOT NULL DEFAULT '{}',
  ADD COLUMN snacks text[] NOT NULL DEFAULT '{}',
  ADD COLUMN snacks_until timestamptz NOT NULL DEFAULT to_timestamp(0);
