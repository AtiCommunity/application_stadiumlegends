/** Clubs as players see them. */
import type pg from "pg";
import type { Club, ClubBadge, ClubCard, ClubList } from "../api.ts";
import { keyOf } from "../accounts/nickname.ts";
import { CLUBS } from "../content/clubs.ts";
import { elevenNames } from "../content/names.ts";
import { may, upgradePrice, type Currency, type Levels, type Role, type Upgrade } from "../game/club.ts";
import { pickLineup, worthIn } from "../game/lineup.ts";
import { FORMATIONS, type Formation } from "../game/formation.ts";
import { numberSide } from "../game/numbers.ts";
import { SETTINGS } from "../game/settings.ts";
import { talent } from "../game/skills.ts";
import { sharedLevel, substituteLevel } from "../game/substitutes.ts";
import type { Tactic } from "../game/tactics.ts";
import type { Position } from "../look.ts";
import { bestOf, readSquads, type Squad } from "./lineup.ts";
import { readResults } from "./results.ts";

type Db = pg.Pool | pg.PoolClient;

const LISTED = 20;
const MOVEMENTS = 30;
const HOUR = 3_600_000;

/** The crests of the clubs run by the game are in the code. */
export const withCrest = <T extends ClubBadge>(club: T): T =>
  ({ ...club, crest: club.crest ?? (club.game !== null && Object.hasOwn(CLUBS, club.game) ? CLUBS[club.game]! : null) });

/** What a match keeps of a club. */
export const copyOf = ({ game, side, name, crest, shirt }: ClubBadge): ClubBadge =>
  ({ game, side, name, crest: game === null ? crest : null, ...(shirt && { shirt }) });

/** What a list shows of a club `c`. */
export const CARD = `c.id, c.game, c.side, c.name, c.crest, c.shirt, c.open,
  (SELECT count(*)::int FROM club_members others WHERE others.club_id = c.id) AS members,
  (SELECT jsonb_build_object('level', p.level, 'division', p.division, 'rank', 1 + (
     SELECT count(*) FROM league_places o WHERE (o.level, o.division) = (p.level, p.division)
       AND (o.points, o.scored - o.conceded, o.scored, -o.slot) > (p.points, p.scored - p.conceded, p.scored, -p.slot)))
   FROM league_places p WHERE p.club_id = c.id) AS league`;

/** When someone who left a club then may choose another one. Null: now. */
export function waitUntil(leftAt: Date | null, now: Date): Date | null {
  const until = new Date((leftAt?.getTime() ?? 0) + SETTINGS.club.waitHours * HOUR);
  return leftAt && until > now ? until : null;
}

const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * 24 * HOUR);
/** Members seen since then are active. */
export const activeSince = (now: Date) => daysBefore(now, SETTINGS.club.activeDays);
/** Those who have not been seen since then are gone. */
export const absentSince = (now: Date) => daysBefore(now, SETTINGS.club.absentDays);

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
    pool.query<ClubCard>(`SELECT ${CARD} FROM clubs c WHERE game IS NOT NULL AND EXISTS (SELECT 1 FROM league_places p WHERE p.club_id = c.id) ORDER BY side, id`),
  ]);
  return { clubs: clubs.rows, gameRun: gameRun.rows.map(withCrest) };
}

/** The players of a club run by the game, `$1`. Those who arrived today have no talent yet. */
export const FICTIONAL = "SELECT place, name, coalesce(talent_points, 0) AS points, nationality FROM fictional_players WHERE club_id = $1";
export interface Fictional {
  place: number;
  name: string;
  points: number;
  nationality: string | null;
}

/** Who fills the places of a club without enough members, as strong as in its matches. `best`: see bestOf. */
export const benchOf = ({ id, game }: Pick<ClubCard, "id" | "game">, fictional: Fictional[], best: number | null) =>
  game === null ? elevenNames(id).map((name, place) => ({ place, name, talent: substituteLevel(best), nationality: null }))
    : fictional.map(({ place, name, points, nationality }) => ({ place, name, talent: Math.max(talent(points), sharedLevel(best)), nationality }));

/** A club and its members, for this reader. Null when it does not exist. */
export async function readClub(pool: pg.Pool, accountId: number, id: number, now: Date): Promise<Club | null> {
  const [{ rows: [card] }, { rows: people }, { rows: [reader] }, { rows: fictional }, squads] = await Promise.all([
    pool.query<ClubCard & { words: string | null; formation: Formation; levels: Levels }>(
      `SELECT ${CARD}, words, formation, jsonb_build_object('stadium', stadium, 'coach', coach, 'manager', manager) AS levels FROM clubs c WHERE c.id = $1`, [id]),
    pool.query<Club["people"][number]>(
      `SELECT p.account_id AS id, number, nickname, position, talent_points AS talent, role, last_seen_at >= $2 AS active
       FROM club_members m JOIN players p USING (account_id) JOIN accounts a ON a.id = p.account_id WHERE club_id = $1
       ORDER BY array_position(ARRAY['president', 'captain', 'member'], role), joined_at, p.account_id`, [id, activeSince(now)]),
    pool.query<{ club_id: number; role: Role; hired: boolean; left_at: Date | null; asked: boolean }>(
      `SELECT club_id, role, hired, left_at, EXISTS (SELECT 1 FROM club_requests r WHERE r.account_id = $1 AND r.club_id = $2) AS asked
       FROM club_members WHERE account_id = $1`, [accountId, id]),
    pool.query<Fictional>(FICTIONAL, [id]),
    readSquads(pool, [id], now),
  ]);
  if (!card || !reader) return null;
  const { words, formation, levels, ...club } = card;
  const squad = squads.get(id) ?? { candidates: [], wishes: [] };
  const lineup = pickLineup(squad.candidates, squad.wishes, FORMATIONS[formation]);
  const bench = benchOf(club, fictional, bestOf(squad.candidates));
  const numbers = numberSide(lineup.map((member) => people.find((person) => person.id === member)?.number ?? null), people.map(({ number }) => number));
  const substitutes = bench.filter(({ place }) => lineup[place] === null).toSorted((a, b) => a.place - b.place)
    .map(({ place, name, talent: worth }) => ({ place, name, talent: worth, number: numbers[place]!, position: FORMATIONS[formation][place]! }));
  return {
    ...withCrest(club),
    ...words && { words },
    levels,
    formation,
    eleven: lineup,
    season: reader.club_id === id ? null : await readResults(pool, id, now),
    inside: reader.club_id === id ? await readInside(pool, id, reader.role, { ...squad, lineup, substitutes }) : null,
    you: reader.club_id === id ? { role: reader.role, hired: reader.hired } : null,
    asked: reader.asked,
    waitUntil: waitUntil(reader.left_at, now)?.toISOString() ?? null,
    people: people.map((person) => ({ ...person, talent: talent(person.talent) })),
    substitutes,
  };
}

/** Who plays now, and who could. */
interface Side extends Squad {
  lineup: (number | null)[];
  substitutes: Club["substitutes"];
}

/** What only the members see. */
async function readInside(pool: pg.Pool, id: number, role: Role, { candidates, wishes, lineup, substitutes }: Side): Promise<Club["inside"]> {
  const [{ rows: [club] }, { rows: movements }, { rows: requests }, { rows: tailors }] = await Promise.all([
    pool.query<Levels & { coins: number; stars: number; formation: Formation; tactic: Tactic }>("SELECT coins, stars, formation, tactic, stadium, coach, manager FROM clubs WHERE id = $1", [id]),
    pool.query<{ nickname: string | null; currency: Currency; amount: number; reason: "donation" | Upgrade; at: Date }>(
      `SELECT nickname, currency, amount, reason, l.created_at AS at FROM club_ledger l LEFT JOIN players USING (account_id)
       WHERE club_id = $1 ORDER BY id DESC LIMIT $2`, [id, MOVEMENTS]),
    pool.query<{ id: number; nickname: string; position: Position; talent: number }>(
      `SELECT account_id AS id, nickname, position, talent_points AS talent FROM club_requests JOIN players USING (account_id)
       WHERE club_id = $1 ORDER BY asked_at, account_id`, [id]),
    pool.query<{ id: number }>("SELECT account_id AS id FROM club_members WHERE club_id = $1 AND tailor ORDER BY account_id", [id]),
  ]);
  // The last member left between two requests.
  if (!club) return null;
  const { coins, stars, formation, tactic, ...levels } = club;
  return {
    coins,
    stars,
    prices: { stadium: upgradePrice(levels.stadium), coach: upgradePrice(levels.coach), manager: upgradePrice(levels.manager) },
    movements: movements.map((movement) => ({ ...movement, at: movement.at.toISOString() })),
    tactic,
    lineup: lineup.map((member, place) => {
      const player = candidates.find(({ accountId }) => accountId === member);
      const worth = player ? worthIn(player, FORMATIONS[formation][place]!) : substitutes.find((one) => one.place === place)?.talent ?? 0;
      return { id: member, wished: member !== null && wishes[place] === member, strength: Math.floor(worth) };
    }),
    requests: may(role, "accept") ? requests.map((request) => ({ ...request, talent: talent(request.talent) })) : null,
    tailors: tailors.map((member) => member.id),
  };
}
