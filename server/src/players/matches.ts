/** The last matches of a player, as everybody may see them. */
import type pg from "pg";
import { keyOf } from "../accounts/nickname.ts";
import type { ClubBadge, PlayerMatch } from "../api.ts";
import { withCrest } from "../clubs/read.ts";
import { oldestKept } from "../matches/clean.ts";

const MATCHES = 30;

/** The latest first, as long as they can be opened. One that goes on is not told. Empty when nobody has this nickname. */
export async function readPlayerMatches(pool: pg.Pool, nickname: string, now: Date): Promise<PlayerMatch[]> {
  const { rows } = await pool.query<Omit<PlayerMatch, "at"> & { at: Date; opponent: ClubBadge }>(
    `SELECT m.id AS match, kick_off AS at, kind = 'league' AS league, side = 'home' AS home,
       CASE side WHEN 'home' THEN away_club ELSE home_club END AS opponent, result -> 'score' AS score,
       (result #>> ARRAY['grades', CASE side WHEN 'home' THEN '0' ELSE '1' END, place::text])::float AS grade
     FROM players JOIN match_players USING (account_id) JOIN matches m ON m.id = match_id
     WHERE nickname_key = $1 AND ends_at <= $2 AND kick_off >= $3 ORDER BY kick_off DESC, m.id DESC LIMIT $4`,
    [keyOf(nickname), now, oldestKept(now), MATCHES]);
  return rows.map(({ at, opponent, score: [first, second], ...row }) =>
    ({ ...row, at: at.toISOString(), opponent: withCrest(opponent), score: row.home ? [first, second] : [second, first] }));
}
