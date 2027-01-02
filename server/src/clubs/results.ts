/** The season of a club, as everybody may see it. */
import type pg from "pg";
import type { Club, ClubBadge } from "../api.ts";
import { pointsOf, type Standing } from "../game/season.ts";
import { withCrest } from "./read.ts";

const RESULTS = 8;

/** Its place in the table, and its last league matches, the latest first. Null while it has no place. A match that goes on is not told. */
export async function readResults(pool: pg.Pool, id: number, now: Date): Promise<Club["season"]> {
  const [{ rows: [place] }, { rows }] = await Promise.all([
    pool.query<Omit<Standing, "slot">>("SELECT played, won, drawn, lost, scored, conceded FROM league_places WHERE club_id = $1", [id]),
    pool.query<{ id: number; at: Date; home: boolean; opponent: ClubBadge; score: [number, number] }>(
      `SELECT m.id, m.kick_off AS at, m.home_slot = p.slot AS home, CASE WHEN m.home_slot = p.slot THEN m.away_club ELSE m.home_club END AS opponent, m.result->'score' AS score
       FROM league_places p JOIN matches m ON m.kind = 'league' AND (m.level, m.division) = (p.level, p.division) AND p.slot IN (m.home_slot, m.away_slot)
       WHERE p.club_id = $1 AND m.ends_at <= $2 AND m.kick_off >= (SELECT starts_on FROM seasons WHERE ended_at IS NULL)
       ORDER BY m.kick_off DESC LIMIT $3`, [id, now, RESULTS]),
  ]);
  if (!place) return null;
  return {
    ...place,
    points: pointsOf(place),
    results: rows.map(({ id: match, at, home, opponent, score: [first, second] }) =>
      ({ match, at: at.toISOString(), home, opponent: withCrest(opponent), score: home ? [first, second] : [second, first] })),
  };
}
