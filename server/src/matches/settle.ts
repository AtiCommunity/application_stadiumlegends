import type pg from "pg";
import { keepRecord, PLAYED, type Played } from "./record.ts";
import { move, type PlayerState } from "../progress/player.ts";

/** Credits every finished match that has not been yet. The player's row is locked: two tabs cannot both do it. */
export async function settleMatches(client: pg.PoolClient, state: PlayerState, now: Date): Promise<void> {
  const { rows } = await client.query<{ id: number; coins: number; popularity: number } & Played>(
    `UPDATE match_players p SET settled_at = $2 FROM matches m
     WHERE m.id = p.match_id AND p.account_id = $1 AND p.settled_at IS NULL AND m.ends_at <= $2
     RETURNING m.id, p.coins, p.popularity, ${PLAYED}`, [state.accountId, now]);
  await keepRecord(client, state.accountId, rows);
  for (const { id, coins, popularity } of rows) {
    await move(client, state, { currency: "coins", amount: coins, reason: "match" }, now);
    state.popularity += popularity;
    if (state.match?.id === id) state.match.settled = true;
  }
}
