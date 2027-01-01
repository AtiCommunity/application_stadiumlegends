-- The last skill trained since the last job: the next one continues the combo or breaks it.
ALTER TABLE players ADD COLUMN training_last text;
-- Combos made under the former rule.
UPDATE players SET training_combo = 0;
