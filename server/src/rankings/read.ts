/** The ranking of the players, always as they are now: nothing is stored but the ranks of the start of the day. */
import type pg from "pg";
import { keyOf } from "../accounts/nickname.ts";
import type { ClubBadge, PlayerRanking, PlayerStanding } from "../api.ts";
import { activeSince, withCrest } from "../clubs/read.ts";
import { parisTime } from "../game/day.ts";
import { FORMATION } from "../game/formation.ts";
import { SEASON_HOUR } from "../game/season.ts";
import type { Position } from "../look.ts";

type Db = pg.Pool | pg.PoolClient;
/** Everybody, those who arrived in the same season as the reader, or those of one country. */
export type Scope = "all" | "season" | { country: string };
/** Who is ranked between themselves. */
export interface Field {
  scope: Scope;
  /** Those who play there only. Null: wherever they play. */
  position: Position | null;
  /** Whether the players of the game are among them. */
  fictional: boolean;
}
const EVERYBODY: Field = { scope: "all", position: null, fictional: true };

const PAGE = 50;
/** As players see it: two players who show the same talent are equal. */
const TALENT = "talent_points / 20";

/**
 * Everybody who is ranked: $1 when someone must have been seen to be active, $2 and $3 when they arrived, $4 the places of the formation.
 * Fictional players were there before everybody: they belong to every season. They come after real ones of the same talent.
 */
export const RANKED = `ranked AS (
  SELECT account_id AS id, nickname, position, ${TALENT} AS talent, popularity, false AS fictional, club_id, nationality
  FROM players JOIN accounts a ON a.id = account_id JOIN club_members USING (account_id)
  WHERE email IS NOT NULL AND last_seen_at >= $1 AND ($2::timestamptz IS NULL OR a.created_at >= $2) AND ($3::timestamptz IS NULL OR a.created_at < $3)
  UNION ALL
  SELECT club_id * 11 + place, name, ($4::text[])[place + 1], ${TALENT}, -1, true, club_id, nationality
  FROM fictional_players JOIN league_places USING (club_id) WHERE talent_points IS NOT NULL)`;
export const ORDER = "talent DESC, popularity DESC, id";

/** Those of the field: $5 is a country, or null for all of them, $6 whether fictional players count, $7 a position, or null. */
const FIELD = `${RANKED}, field AS (
  SELECT * FROM ranked WHERE ($5::text IS NULL OR nationality = $5) AND ($6 OR NOT fictional) AND ($7::text IS NULL OR position = $7))`;

/** When those who arrived in the same season as this player did. Both are null for everybody. */
async function arrivals(db: Db, accountId: number, scope: Scope): Promise<[Date | null, Date | null]> {
  if (scope !== "season") return [null, null];
  const [{ rows: [account] }, { rows: seasons }] = await Promise.all([
    db.query<{ created_at: Date }>("SELECT created_at FROM accounts WHERE id = $1", [accountId]),
    db.query<{ starts_on: string }>("SELECT DISTINCT starts_on::text FROM seasons ORDER BY 1"),
  ]);
  const starts = seasons.map((season) => parisTime(season.starts_on, SEASON_HOUR));
  const arrived = account?.created_at ?? new Date(0);
  // Before the first season, or during the last one: one of the two ends is open.
  return [starts.findLast((start) => start <= arrived) ?? new Date(0), starts.find((start) => start > arrived) ?? null];
}

const bounds = async (db: Db, accountId: number, { scope, position, fictional }: Field, now: Date) =>
  [activeSince(now), ...await arrivals(db, accountId, scope), FORMATION, typeof scope === "object" ? scope.country : null, fictional, position];

/** Where this player is, or would be if they were not a guest. Null when their account has just been deleted. */
export async function readStanding(db: Db, accountId: number, now: Date, field = EVERYBODY): Promise<PlayerStanding | null> {
  const { rows: [you] } = await db.query<{ above: number; talent: number; guest: boolean; day_rank: number | null; rival: string | null; rival_talent: number | null }>(
    `WITH ${FIELD}, me AS (
       SELECT account_id AS id, ${TALENT} AS talent, popularity, email IS NULL AS guest, (SELECT rank FROM daily_ranks d WHERE d.account_id = p.account_id) AS day_rank
       FROM players p JOIN accounts a ON a.id = account_id WHERE account_id = $8
     ), above AS (
       SELECT r.nickname, r.talent, r.popularity, r.id FROM field r, me
       WHERE (r.fictional OR r.id <> me.id) AND (r.talent, r.popularity, -r.id) > (me.talent, me.popularity, -me.id)
     ) SELECT me.talent, guest, day_rank, (SELECT count(*)::int FROM above) AS above, rival.nickname AS rival, rival.talent AS rival_talent
       FROM me LEFT JOIN (SELECT * FROM above ORDER BY talent, popularity, id DESC LIMIT 1) rival ON true`,
    [...await bounds(db, accountId, field, now), accountId]);
  if (!you) return null;
  const rank = you.above + 1;
  const { scope, position, fictional } = field;
  return {
    rank,
    // The ranks of the morning are those among everybody.
    change: scope === "all" && position === null && fictional && !you.guest && you.day_rank !== null ? you.day_rank - rank : null,
    rival: you.rival === null ? null : { nickname: you.rival, talent: you.rival_talent!, gap: you.rival_talent! - you.talent },
    guest: you.guest,
  };
}

const belongs = async (pool: pg.Pool, accountId: number, { scope, position }: Field) =>
  (await pool.query("SELECT 1 FROM players WHERE account_id = $1 AND ($2::text IS NULL OR nationality = $2) AND ($3::text IS NULL OR position = $3)",
    [accountId, typeof scope === "object" ? scope.country : null, position])).rows.length > 0;

/** A name without its accents, capitals and separators, as `keyOf` writes it: fictional players have no key of their own. */
const KEY = String.raw`regexp_replace(lower(normalize(nickname, NFKD)), E'[\u0300-\u036f _''-]', '', 'g')`;

/** The rank of the name that is the closest to this one in the field: the same, then one that starts like it, then one that holds it. */
async function findRank(pool: pg.Pool, values: unknown[], name: string): Promise<number | null> {
  // Only letters and digits are left: nothing that LIKE would read in its own way.
  const key = keyOf(name).replace(/[^\p{L}\p{N}]/gu, "");
  if (key === "") return null;
  const { rows: [found] } = await pool.query<{ rank: number }>(
    `WITH ${FIELD}, numbered AS (SELECT ${KEY} AS key, (row_number() OVER (ORDER BY ${ORDER}))::int AS rank FROM field)
     SELECT rank FROM numbered WHERE key LIKE '%' || $8 || '%' ORDER BY key LIKE $8 || '%' DESC, length(key), rank LIMIT 1`, [...values, key]);
  return found?.rank ?? null;
}

const pageWith = (rank: number) => Math.floor((rank - 1) / PAGE) * PAGE + 1;

/** What the reader wants to see. */
export interface Wanted {
  /** The first rank of the page. */
  from: number | null;
  /** A name to find: its page then opens. */
  name: string | null;
}

/** A page of the ranking. Without `from`, the one where the reader is. Without `fictional`, real players are ranked between themselves. */
export async function rankPlayers(pool: pg.Pool, accountId: number, field: Field, { from, name }: Wanted, now: Date): Promise<PlayerRanking> {
  const you = await belongs(pool, accountId, field) ? await readStanding(pool, accountId, now, field) : null;
  const values = await bounds(pool, accountId, field, now);
  const found = name === null ? undefined : await findRank(pool, values, name);
  const start = from ?? pageWith(found ?? you?.rank ?? 1);
  const [{ rows: [all] }, { rows }] = await Promise.all([
    pool.query<{ total: number }>(`WITH ${FIELD} SELECT count(*)::int AS total FROM field`, values),
    pool.query<Omit<PlayerRanking["players"][number], "club" | "rank"> & { [key in keyof ClubBadge]: ClubBadge[key] | null }>(
      `WITH ${FIELD}, page AS (SELECT * FROM field ORDER BY ${ORDER} LIMIT ${PAGE} OFFSET $9)
<<<<<<< HEAD
       SELECT nickname, position, talent, fictional, NOT fictional AND page.id = $8 AS you, game, side, name, crest
       FROM page LEFT JOIN clubs c ON c.id = club_id ORDER BY talent DESC, popularity DESC, page.id`, [...values, accountId, start - 1]),
=======
       SELECT nickname, position, talent, fictional, CASE WHEN fictional THEN jsonb_build_object('club', club_id, 'place', page.id - club_id * 11) END AS seat, NOT fictional AND page.id = $8 AS you, game, side, name, crest
       FROM page JOIN clubs c ON c.id = club_id ORDER BY talent DESC, popularity DESC, page.id`, [...values, accountId, start - 1]),
>>>>>>> origin/main
  ]);
  return {
    from: start,
    total: all!.total,
    ...found !== undefined && { found },
    you,
    players: rows.map(({ game, side, name, crest, ...player }, index) => ({ ...player, rank: start + index, club: side === null ? null : withCrest({ game, side, name, crest }) })),
  };
}

/** The rank of a player of the game among everybody. Null for the substitutes of a club run by players, who are not ranked. */
export async function rankOfCharacter(pool: pg.Pool, clubId: number, place: number, now: Date): Promise<number | null> {
  const { rows: [found] } = await pool.query<{ rank: number }>(
    `WITH ${RANKED}, numbered AS (SELECT id, fictional, (row_number() OVER (ORDER BY ${ORDER}))::int AS rank FROM ranked)
     SELECT rank FROM numbered WHERE fictional AND id = $5`, [activeSince(now), null, null, FORMATION, clubId * 11 + place]);
  return found?.rank ?? null;
}

/** The same for one nationality, that of the reader unless another is asked. */
export async function rankNation(pool: pg.Pool, accountId: number, asked: string | null, { position, fictional }: Omit<Field, "scope">, wanted: Wanted, now: Date): Promise<PlayerRanking> {
  const [{ rows: [own] }, { rows: countries }] = await Promise.all([
    pool.query<{ nationality: string | null }>("SELECT nationality FROM players WHERE account_id = $1", [accountId]),
    pool.query<{ code: string; players: number }>(
      `WITH ${RANKED} SELECT nationality AS code, count(*)::int AS players FROM ranked WHERE nationality IS NOT NULL AND ($5 OR NOT fictional) AND ($6::text IS NULL OR position = $6) GROUP BY 1 ORDER BY 1`,
      [activeSince(now), null, null, FORMATION, fictional, position]),
  ]);
  const country = asked ?? own?.nationality ?? null;
  const ranking = country === null ? { from: 1, total: 0, you: null, players: [] } : await rankPlayers(pool, accountId, { scope: { country }, position, fictional }, wanted, now);
  return { ...ranking, nation: { country, countries } };
}

/** Keeps the ranks of this moment, to tell later who climbed. */
export async function keepRanks(client: pg.PoolClient, now: Date): Promise<void> {
  await client.query("DELETE FROM daily_ranks");
  await client.query(
    `WITH ${RANKED}, numbered AS (SELECT id, fictional, row_number() OVER (ORDER BY ${ORDER}) AS rank FROM ranked)
     INSERT INTO daily_ranks (account_id, rank) SELECT id, rank FROM numbered WHERE NOT fictional`, [activeSince(now), null, null, FORMATION]);
}
