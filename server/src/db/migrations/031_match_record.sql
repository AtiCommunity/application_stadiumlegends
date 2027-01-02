-- What every settled match left to a player: matches themselves are deleted after a while. See game/record.ts.
ALTER TABLE players
  ADD COLUMN won integer NOT NULL DEFAULT 0,
  ADD COLUMN drawn integer NOT NULL DEFAULT 0,
  ADD COLUMN lost integer NOT NULL DEFAULT 0,
  ADD COLUMN goals integer NOT NULL DEFAULT 0,
  -- Attacks that no defender stopped, goals included.
  ADD COLUMN shots integer NOT NULL DEFAULT 0,
  ADD COLUMN saves integer NOT NULL DEFAULT 0,
  ADD COLUMN blocks integer NOT NULL DEFAULT 0,
  -- As a goalkeeper or a defender.
  ADD COLUMN clean_sheets integer NOT NULL DEFAULT 0;

-- The matches that are still there count too.
UPDATE players a SET
  won = t.won, drawn = t.drawn, lost = t.lost, goals = t.goals, shots = t.shots, saves = t.saves, blocks = t.blocks, clean_sheets = t.clean_sheets
FROM (
  SELECT account_id,
    count(*) FILTER (WHERE own > other) AS won,
    count(*) FILTER (WHERE own = other) AS drawn,
    count(*) FILTER (WHERE own < other) AS lost,
    sum(own_moments.goals) AS goals, sum(own_moments.shots) AS shots, sum(own_moments.saves) AS saves, sum(own_moments.blocks) AS blocks,
    count(*) FILTER (WHERE other = 0 AND position IN ('goalkeeper', 'defender')) AS clean_sheets
  FROM (
    SELECT p.account_id, p.side, p.place, m.result,
      (m.result -> 'score' ->> CASE p.side WHEN 'home' THEN 0 ELSE 1 END)::integer AS own,
      (m.result -> 'score' ->> CASE p.side WHEN 'home' THEN 1 ELSE 0 END)::integer AS other,
      (CASE p.side WHEN 'home' THEN m.home ELSE m.away END) #>> ARRAY['players', p.place::text, 'position'] AS position
    FROM match_players p JOIN matches m ON m.id = p.match_id WHERE p.settled_at IS NOT NULL
  ) played
  CROSS JOIN LATERAL (
    SELECT
      count(*) FILTER (WHERE attacks AND action = 'goal') AS goals,
      count(*) FILTER (WHERE attacks AND action <> 'block') AS shots,
      count(*) FILTER (WHERE defends AND action = 'save') AS saves,
      count(*) FILTER (WHERE defends AND action = 'block') AS blocks
    FROM (
      SELECT moment ->> 'action' AS action,
        moment ->> 'side' = side AND (moment ->> 'actor')::integer = place AS attacks,
        moment ->> 'side' <> side AND (moment ->> 'rival')::integer = place AS defends
      FROM jsonb_array_elements(result -> 'moments') AS moment
    ) moments
  ) own_moments
  GROUP BY account_id
) t
WHERE t.account_id = a.account_id;
