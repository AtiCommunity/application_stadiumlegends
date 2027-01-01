import type pg from "pg";

const HOUR = 3_600_000;
const ACTIVE_DAYS = 7;
/** With fewer players, a median says nothing. */
const ENOUGH_PLAYERS = 20;

/** The median talent of the active players, read at most once an hour. Null while there are too few of them. */
export function createMedian(pool: pg.Pool) {
  let known: { at: number; median: number | null } | null = null;
  return async (now: Date): Promise<number | null> => {
    if (known && now.getTime() - known.at < HOUR) return known.median;
    const { rows } = await pool.query<{ players: number; median: number | null }>(
      `SELECT count(*) AS players, percentile_cont(0.5) WITHIN GROUP (ORDER BY talent_points) AS median
       FROM players JOIN accounts ON accounts.id = players.account_id WHERE last_seen_at > $1`,
      [new Date(now.getTime() - ACTIVE_DAYS * 24 * HOUR)],
    );
    const { players, median } = rows[0]!;
    known = { at: now.getTime(), median: players >= ENOUGH_PLAYERS ? median : null };
    return known.median;
  };
}
