-- Each item is owned once. The server keeps one worn item per slot.
CREATE TABLE owned_items (
  account_id bigint NOT NULL REFERENCES players ON DELETE CASCADE,
  item text NOT NULL,
  worn boolean NOT NULL DEFAULT false,
  bought_at timestamptz NOT NULL,
  PRIMARY KEY (account_id, item)
);

ALTER TABLE players
  -- The items of a given game day: on any other day the server draws new ones.
  ADD COLUMN shop_day text NOT NULL DEFAULT '',
  ADD COLUMN shop_items text[] NOT NULL DEFAULT '{}',
  ADD COLUMN food text,
  ADD COLUMN food_until timestamptz,
  ADD CHECK ((food IS NULL) = (food_until IS NULL));
