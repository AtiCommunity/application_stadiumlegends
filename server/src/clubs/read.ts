/** Clubs as players see them. */
import type pg from "pg";
import type { Club, ClubBadge, ClubCard, ClubList } from "../api.ts";
import { keyOf } from "../accounts/nickname.ts";
import { CLUBS } from "../content/clubs.ts";
import { SETTINGS } from "../game/settings.ts";
import { talent } from "../game/skills.ts";

type Db = pg.Pool | pg.PoolClient;

const LISTED = 20;
const HOUR = 3_600_000;

/** The crests of the clubs run by the game are in the code. */
export const withCrest = <T extends ClubBadge>(club: T): T =>
  ({ ...club, crest: club.crest ?? (club.game !== null && Object.hasOwn(CLUBS, club.game) ? CLUBS[club.game]! : null) });

/** What a match keeps of a club. */
export const copyOf = ({ game, side, name, crest }: ClubBadge): ClubBadge => ({ game, side, name, crest: game === null ? crest : null });

const CARD = `c.id, c.game, c.side, c.name, c.crest, c.open,
  (SELECT count(*)::int FROM club_members others WHERE others.club_id = c.id) AS members`;

/** When someone who left a club then may choose another one. Null: now. */
export function waitUntil(leftAt: Date | null, now: Date): Date | null {
  const until = new Date((leftAt?.getTime() ?? 0) + SETTINGS.club.waitHours * HOUR);
  return leftAt && until > now ? until : null;
}

/** Members seen since then are active. */
export const activeSince = (now: Date) => new Date(now.getTime() - SETTINGS.club.activeDays * 24 * HOUR);

/** The club of a player. Null when their account has just been deleted. */
export async function readCard(db: Db, accountId: number): Promise<ClubCard | null> {
  const { rows: [card] } = await db.query<ClubCard>(
    `SELECT ${CARD} FROM clubs c JOIN club_members m ON m.club_id = c.id WHERE m.account_id = $1`, [accountId]);
  return card ? withCrest(card) : null;
}

export async function listClubs(pool: pg.Pool, search: string): Promise<ClubList> {
  // Only letters and digits are left: nothing that LIKE would read in its own way.
  const key = keyOf(search).replace(/[^\p{L}\p{N}]/gu, "");
  const [clubs, gameRun] = await Promise.all([
    search === ""
      ? pool.query<ClubCard>(
        `SELECT * FROM (SELECT ${CARD} FROM clubs c WHERE game IS NULL AND open) found WHERE members < $1 ORDER BY members DESC, id DESC LIMIT $2`,
        [SETTINGS.club.places, LISTED])
      : pool.query<ClubCard>(
        `SELECT ${CARD} FROM clubs c WHERE name_key LIKE '%' || $1 || '%' AND $1 <> '' ORDER BY length(name_key), id LIMIT $2`, [key, LISTED]),
    pool.query<ClubCard>(`SELECT ${CARD} FROM clubs c WHERE game IS NOT NULL ORDER BY side, id`),
  ]);
  return { clubs: clubs.rows, gameRun: gameRun.rows.map(withCrest) };
}

/** A club and its members, for this reader. Null when it does not exist. */
export async function readClub(pool: pg.Pool, accountId: number, id: number, now: Date): Promise<Club | null> {
  const [{ rows: [card] }, { rows: people }, { rows: [reader] }] = await Promise.all([
    pool.query<ClubCard>(`SELECT ${CARD} FROM clubs c WHERE c.id = $1`, [id]),
    pool.query<Club["people"][number]>(
      `SELECT p.account_id AS id, nickname, position, talent_points AS talent, role, last_seen_at >= $2 AS active
       FROM club_members m JOIN players p USING (account_id) JOIN accounts a ON a.id = p.account_id WHERE club_id = $1
       ORDER BY array_position(ARRAY['president', 'captain', 'member'], role), joined_at, p.account_id`, [id, activeSince(now)]),
    pool.query<{ club_id: number; role: Club["people"][number]["role"]; hired: boolean; left_at: Date | null; asked: boolean }>(
      `SELECT club_id, role, hired, left_at, EXISTS (SELECT 1 FROM club_requests r WHERE r.account_id = $1 AND r.club_id = $2) AS asked
       FROM club_members WHERE account_id = $1`, [accountId, id]),
  ]);
  if (!card || !reader) return null;
  return {
    ...withCrest(card),
    you: reader.club_id === id ? { role: reader.role, hired: reader.hired } : null,
    asked: reader.asked,
    waitUntil: waitUntil(reader.left_at, now)?.toISOString() ?? null,
    people: people.map((person) => ({ ...person, talent: talent(person.talent) })),
  };
}
