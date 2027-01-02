-- More of what every settled match leaves to a player. See game/record.ts.
ALTER TABLE players
  ADD COLUMN duels_won integer NOT NULL DEFAULT 0,
  -- Opponents left behind by a pass, or by a dribble, on the way to a shot.
  ADD COLUMN passes integer NOT NULL DEFAULT 0,
  ADD COLUMN dribbles integer NOT NULL DEFAULT 0;

-- The matches that are still there count too. The oldest ones know nothing of it.
UPDATE players a SET duels_won = t.duels_won, passes = t.passes, dribbles = t.dribbles
FROM (
  SELECT p.account_id,
    sum(coalesce((m.result #>> ARRAY['duels', CASE p.side WHEN 'home' THEN '0' ELSE '1' END, p.place::text, '0'])::integer, 0)) AS duels_won,
    sum(own.passes) AS passes, sum(own.dribbles) AS dribbles
  FROM match_players p JOIN matches m ON m.id = p.match_id
  CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE moment ->> 'way' = 'pass') AS passes, count(*) FILTER (WHERE moment ->> 'way' = 'dribble') AS dribbles
    FROM jsonb_array_elements(m.result -> 'moments') AS moment
    WHERE moment ->> 'side' = p.side AND (moment ->> 'actor')::integer = p.place AND moment ->> 'action' <> 'block'
  ) own
  WHERE p.settled_at IS NOT NULL GROUP BY p.account_id
) t
WHERE t.account_id = a.account_id;
