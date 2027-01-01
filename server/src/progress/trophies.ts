/** What the seasons brought, paid at the next visit. */
import type pg from "pg";
import type { Trophy } from "../api.ts";
import { withCrest } from "../clubs/read.ts";
import { move, type PlayerState } from "./player.ts";

/** The latest season, then the most precious. */
export const NEWEST_FIRST = "season_id DESC, array_position(ARRAY['podium', 'champion', 'arrivals', 'promoted'], kind)";

export const isTrophyWaiting = async (pool: pg.Pool, accountId: number): Promise<boolean> =>
  (await pool.query("SELECT 1 FROM trophies WHERE account_id = $1 AND paid_at IS NULL LIMIT 1", [accountId])).rows.length > 0;

/** Empty when everything is already paid. */
export async function payTrophies(client: pg.PoolClient, state: PlayerState, now: Date): Promise<Trophy[]> {
  const { rows } = await client.query<Trophy>(
    `WITH paid AS (UPDATE trophies SET paid_at = $2 WHERE account_id = $1 AND paid_at IS NULL RETURNING *)
     SELECT season_id AS season, kind, rank, club, stars FROM paid ORDER BY ${NEWEST_FIRST}`, [state.accountId, now]);
  const stars = rows.reduce((total, trophy) => total + trophy.stars, 0);
  if (stars > 0) await move(client, state, { currency: "stars", amount: stars, reason: "season" }, now);
  return rows.map((trophy) => ({ ...trophy, club: trophy.club && withCrest(trophy.club) }));
}
