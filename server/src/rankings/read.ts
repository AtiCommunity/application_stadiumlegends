/** The ranking of the players, always as they are now: nothing is stored but the ranks of the start of the day. */
import type pg from "pg";
import type { ClubBadge, PlayerRanking, PlayerStanding } from "../api.ts";
import { activeSince, withCrest } from "../clubs/read.ts";
import { parisTime } from "../game/day.ts";
import { FORMATION } from "../game/formation.ts";
import { SEASON_HOUR } from "../game/season.ts";

type Db = pg.Pool | pg.PoolClient;
export type Scope = "all" | "season";

const PAGE = 50;
/** As players see it: two players who show the same talent are equal. */
const TALENT = "talent_points / 20";

/**
 * Everybody who is ranked: $1 when someone must have been seen to be active, $2 and $3 when they arrived, $4 the places of the formation.
 * Without $2 and $3, fictional players too. They come after real ones of the same talent.
 */
export const RANKED = `ranked AS (
  SELECT account_id AS id, nickname, position, ${TALENT} AS talent, popularity, false AS fictional, club_id
  FROM players JOIN accounts a ON a.id = account_id JOIN club_members USING (account_id)
  WHERE email IS NOT NULL AND last_seen_at >= $1 AND ($2::timestamptz IS NULL OR a.created_at >= $2) AND ($3::timestamptz IS NULL OR a.created_at < $3)
  UNION ALL
  SELECT club_id * 11 + place, name, ($4::text[])[place + 1], ${TALENT}, -1, true, club_id
  FROM fictional_players JOIN league_places USING (club_id) WHERE talent_points IS NOT NULL AND $2::timestamptz IS NULL AND $3::timestamptz IS NULL)`;
export const ORDER = "talent DESC, popularity DESC, id";

/** When those who arrived in the same season as this player did. Both are null for everybody. */
async function arrivals(db: Db, accountId: number, scope: Scope): Promise<[Date | null, Date | null]> {
  if (scope === "all") return [null, null];
  const [{ rows: [account] }, { rows: seasons }] = await Promise.all([
    db.query<{ created_at: Date }>("SELECT created_at FROM accounts WHERE id = $1", [accountId]),
    db.query<{ starts_on: string }>("SELECT DISTINCT starts_on::text FROM seasons ORDER BY 1"),
  ]);
  const starts = seasons.map((season) => parisTime(season.starts_on, SEASON_HOUR));
  const arrived = account?.created_at ?? new Date(0);
  // Before the first season, or during the last one: one of the two ends is open.
  return [starts.findLast((start) => start <= arrived) ?? new Date(0), starts.find((start) => start > arrived) ?? null];
}

const bounds = async (db: Db, accountId: number, scope: Scope, now: Date) => [activeSince(now), ...await arrivals(db, accountId, scope), FORMATION];

/** Where this player is, or would be if they were not a guest. Null when their account has just been deleted. */
export async function readStanding(db: Db, accountId: number, scope: Scope, now: Date): Promise<PlayerStanding | null> {
  const { rows: [you] } = await db.query<{ above: number; talent: number; guest: boolean; day_rank: number | null; rival: string | null; rival_talent: number | null }>(
    `WITH ${RANKED}, me AS (
       SELECT account_id AS id, ${TALENT} AS talent, popularity, email IS NULL AS guest, (SELECT rank FROM daily_ranks d WHERE d.account_id = p.account_id) AS day_rank
       FROM players p JOIN accounts a ON a.id = account_id WHERE account_id = $5
     ), above AS (
       SELECT r.nickname, r.talent, r.popularity, r.id FROM ranked r, me
       WHERE (r.fictional OR r.id <> me.id) AND (r.talent, r.popularity, -r.id) > (me.talent, me.popularity, -me.id)
     ) SELECT me.talent, guest, day_rank, (SELECT count(*)::int FROM above) AS above, rival.nickname AS rival, rival.talent AS rival_talent
       FROM me LEFT JOIN (SELECT * FROM above ORDER BY talent, popularity, id DESC LIMIT 1) rival ON true`,
    [...await bounds(db, accountId, scope, now), accountId]);
  if (!you) return null;
  const rank = you.above + 1;
  return {
    rank,
    change: scope === "all" && !you.guest && you.day_rank !== null ? you.day_rank - rank : null,
    rival: you.rival === null ? null : { nickname: you.rival, talent: you.rival_talent!, gap: you.rival_talent! - you.talent },
    guest: you.guest,
  };
}

/** A page of the ranking. Without `from`, the one where the reader is. */
export async function rankPlayers(pool: pg.Pool, accountId: number, scope: Scope, from: number | null, now: Date): Promise<PlayerRanking> {
  const you = await readStanding(pool, accountId, scope, now);
  const start = from ?? Math.floor(((you?.rank ?? 1) - 1) / PAGE) * PAGE + 1;
  const values = await bounds(pool, accountId, scope, now);
  const [{ rows: [all] }, { rows }] = await Promise.all([
    pool.query<{ total: number }>(`WITH ${RANKED} SELECT count(*)::int AS total FROM ranked`, values),
    pool.query<Omit<PlayerRanking["players"][number], "club" | "rank"> & ClubBadge>(
      `WITH ${RANKED}, page AS (SELECT * FROM ranked ORDER BY ${ORDER} LIMIT ${PAGE} OFFSET $6)
       SELECT nickname, position, talent, fictional, NOT fictional AND page.id = $5 AS you, game, side, name, crest
       FROM page JOIN clubs c ON c.id = club_id ORDER BY talent DESC, popularity DESC, page.id`, [...values, accountId, start - 1]),
  ]);
  return {
    from: start,
    total: all!.total,
    you,
    players: rows.map(({ game, side, name, crest, ...player }, index) => ({ ...player, rank: start + index, club: withCrest({ game, side, name, crest }) })),
  };
}

/** Keeps the ranks of this moment, to tell later who climbed. */
export async function keepRanks(client: pg.PoolClient, now: Date): Promise<void> {
  await client.query("DELETE FROM daily_ranks");
  await client.query(
    `WITH ${RANKED}, numbered AS (SELECT id, fictional, row_number() OVER (ORDER BY ${ORDER}) AS rank FROM ranked)
     INSERT INTO daily_ranks (account_id, rank) SELECT id, rank FROM numbered WHERE NOT fictional`, [activeSince(now), null, null, FORMATION]);
}
