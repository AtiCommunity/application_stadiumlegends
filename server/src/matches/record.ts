/** The record of a player over all their matches, kept when old matches are deleted. */
import type pg from "pg";
import type { CareerRecord } from "../api.ts";
import type { PlayedMatch } from "../game/match.ts";
import { addRecords, NO_RECORD, recordOf } from "../game/record.ts";
import type { Position } from "../look.ts";

/** What recordOf needs, from a match `m` and its player `p`. */
export const PLAYED = "m.result, p.side, p.place, (CASE p.side WHEN 'home' THEN m.home ELSE m.away END) #>> ARRAY['players', p.place::text, 'position'] AS position";

export interface Played {
  result: PlayedMatch;
  side: "home" | "away";
  place: number;
  position: Position;
}

const total = (played: Played[]) => played.map(({ result, side, place, position }) => recordOf(result, side, place, position)).reduce(addRecords, NO_RECORD);

/** Adds matches that have just been settled. The player's row is locked. */
export async function keepRecord(client: pg.PoolClient, accountId: number, played: Played[]): Promise<void> {
  if (played.length === 0) return;
  const { won, drawn, lost, goals, shots, saves, blocks, cleanSheets, duelsWon, passes, dribbles } = total(played);
  await client.query(
    `UPDATE players SET won = won + $2, drawn = drawn + $3, lost = lost + $4, goals = goals + $5, shots = shots + $6,
       saves = saves + $7, blocks = blocks + $8, clean_sheets = clean_sheets + $9,
       duels_won = duels_won + $10, passes = passes + $11, dribbles = dribbles + $12 WHERE account_id = $1`,
    [accountId, won, drawn, lost, goals, shots, saves, blocks, cleanSheets, duelsWon, passes, dribbles]);
}

/** Up to date even for those who have not come back since their last match. */
export async function readRecord(pool: pg.Pool, accountId: number, now: Date): Promise<CareerRecord> {
  // In one query: a match settled meanwhile is counted once.
  const { rows } = await pool.query<CareerRecord & { result: PlayedMatch | null } & Omit<Played, "result">>(
    `SELECT won, drawn, lost, goals, shots, saves, blocks, clean_sheets AS "cleanSheets", duels_won AS "duelsWon", passes, dribbles, waiting.*
     FROM players a LEFT JOIN LATERAL (SELECT ${PLAYED} FROM match_players p JOIN matches m ON m.id = p.match_id
       WHERE p.account_id = a.account_id AND p.settled_at IS NULL AND m.ends_at <= $2) waiting ON true
     WHERE a.account_id = $1`, [accountId, now]);
  const [kept] = rows;
  if (!kept) return NO_RECORD;
  const waiting = rows.flatMap(({ result, side, place, position }) => (result ? [{ result, side, place, position }] : []));
  return addRecords(kept, total(waiting));
}
