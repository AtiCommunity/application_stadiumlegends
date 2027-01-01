import type pg from "pg";
import { SETTINGS } from "../game/settings.ts";

/** Matches that kicked off before this can no longer be read. */
export const oldestKept = (now: Date) => new Date(now.getTime() - SETTINGS.match.daysKept * 86_400_000);

/** Deletes old matches, except those that still owe someone a reward. Answers how many. */
export async function deleteOldMatches(pool: pg.Pool, now: Date): Promise<number> {
  const { rowCount } = await pool.query(
    `DELETE FROM matches m WHERE kick_off < $1
       AND NOT EXISTS (SELECT 1 FROM match_players p WHERE p.match_id = m.id AND p.settled_at IS NULL)`, [oldestKept(now)]);
  return rowCount ?? 0;
}
