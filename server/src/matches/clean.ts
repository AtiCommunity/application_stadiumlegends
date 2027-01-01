import type pg from "pg";
import { SETTINGS } from "../game/settings.ts";
import { changeState } from "../progress/player.ts";
import { settleMatches } from "./settle.ts";

/** Matches that kicked off before this can no longer be read. */
export const oldestKept = (now: Date) => new Date(now.getTime() - SETTINGS.match.daysKept * 86_400_000);

/** Pays what old matches still owe to players who have not come since, then deletes them. Answers how many. */
export async function deleteOldMatches(pool: pg.Pool, now: Date): Promise<number> {
  const before = oldestKept(now);
  const { rows } = await pool.query<{ account_id: number }>(
    "SELECT DISTINCT account_id FROM match_players p JOIN matches m ON m.id = p.match_id WHERE kick_off < $1 AND settled_at IS NULL", [before]);
  for (const { account_id: accountId } of rows) {
    await changeState(pool, accountId, now, (state, client) => settleMatches(client, state, now));
  }
  const { rowCount } = await pool.query(
    `DELETE FROM matches m WHERE kick_off < $1 AND (counted OR kind <> 'league')
       AND NOT EXISTS (SELECT 1 FROM match_players p WHERE p.match_id = m.id AND p.settled_at IS NULL)`, [before]);
  await pool.query("DELETE FROM kick_offs WHERE at < $1", [before]);
  return rowCount ?? 0;
}
