/** Tables and rankings of the clubs, as players see them. */
import type pg from "pg";
import type { ClubBadge, ClubCard, ClubRanking, League, NextMatch } from "../api.ts";
import { CARD, withCrest } from "../clubs/read.ts";
import { nextKickOff } from "../game/kickoffs.ts";
import { pairs, pointsOf, ROUNDS, seasonEnd, seasonStart, sortTable, zone, type Standing } from "../game/season.ts";
import { readSeason } from "./seasons.ts";

const PAGE = 50;
const STANDING = "slot, played, won, drawn, lost, scored, conceded";

/** Null when this league does not exist. */
export async function readLeague(pool: pg.Pool, level: number, division: number, now: Date): Promise<League | null> {
  const [season, { rows }, { rows: [lowest] }] = await Promise.all([
    readSeason(pool),
    pool.query<Standing & { club: ClubCard | null }>(
      `SELECT ${STANDING}, (SELECT to_jsonb(card) FROM (SELECT ${CARD} FROM clubs c WHERE c.id = place.club_id) card) AS club
       FROM league_places place WHERE level = $1 AND division = $2`, [level, division]),
    pool.query<{ level: number }>("SELECT max(level) AS level FROM league_places"),
  ]);
  if (rows.length === 0) return null;
  const levels = lowest!.level;
  return {
    level, division, levels,
    round: season?.rounds ?? 0,
    rounds: ROUNDS,
    endsAt: seasonEnd(season?.startsOn ?? seasonStart(now)).toISOString(),
    places: sortTable(rows).map(({ slot: _slot, club, ...place }, index) => ({
      ...place, club: club && withCrest(club), rank: index + 1, points: pointsOf(place), zone: zone(level, levels, index + 1),
    })),
  };
}

/**
 * Every club, by level, then as in the tables. Without `from`, the page of the club asked for, or of the reader's.
 * Without `fictional`, only those that have a real member, the reader's among them.
 */
export async function rankClubs(pool: pg.Pool, accountId: number, { from, club }: { from: number | null; club: number | null }, fictional: boolean): Promise<ClubRanking> {
  const ranked = `SELECT club_id, points, row_number() OVER (ORDER BY level, points DESC, scored - conceded DESC, scored DESC, division, slot)::int AS rank
    FROM league_places p WHERE club_id IS NOT NULL${fictional ? "" : " AND EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = p.club_id)"}`;
  const { rows: [about] } = await pool.query<{ total: number; yours: number | null; found: number | null }>(
    `WITH ranked AS (${ranked}) SELECT count(*)::int AS total,
       (SELECT rank FROM ranked JOIN club_members USING (club_id) WHERE account_id = $1) AS yours,
       (SELECT rank FROM ranked WHERE club_id = $2) AS found FROM ranked`, [accountId, club]);
  const { total, yours, found } = about!;
  const start = from ?? Math.floor(((found ?? yours ?? 1) - 1) / PAGE) * PAGE + 1;
  const { rows } = await pool.query<ClubCard & { rank: number; points: number }>(
    `WITH ranked AS (${ranked}) SELECT ${CARD}, r.rank, r.points FROM ranked r JOIN clubs c ON c.id = r.club_id
     WHERE r.rank >= $1 AND r.rank < $1 + $2 ORDER BY r.rank`, [start, PAGE]);
  return { from: start, total, yours, ...club !== null && { found }, clubs: rows.map(withCrest) };
}

/** What the club of this player plays next. Null without a club. */
export async function readNextMatch(pool: pg.Pool, accountId: number, now: Date): Promise<NextMatch | null> {
  if (!(await pool.query("SELECT 1 FROM club_members WHERE account_id = $1 AND club_id IS NOT NULL", [accountId])).rowCount) return null;
  const kickOff = nextKickOff(now);
  const at = kickOff.toISOString();
  const season = await readSeason(pool);
  if (!season) return { at, league: false, opponent: null };
  // The first round of the next season: nobody knows yet who goes up or down.
  if (kickOff >= seasonEnd(season.startsOn)) return { at, league: true, opponent: null };
  if (season.rounds >= ROUNDS) return { at, league: false, opponent: null };
  const { rows } = await pool.query<ClubBadge & { slot: number; own: boolean }>(
    `SELECT p.slot, p.club_id = m.club_id AS own, game, side, name, crest
     FROM club_members m JOIN league_places mine USING (club_id) JOIN league_places p ON (p.level, p.division) = (mine.level, mine.division)
     JOIN clubs c ON c.id = p.club_id WHERE m.account_id = $1`, [accountId]);
  const own = rows.find((row) => row.own)?.slot;
  const pair = pairs(season.rounds).find((slots) => slots.some((slot) => slot === own));
  const other = pair && rows.find(({ slot }) => slot !== own && pair.includes(slot));
  return { at, league: true, opponent: other ? withCrest({ game: other.game, side: other.side, name: other.name, crest: other.crest }) : null };
}
