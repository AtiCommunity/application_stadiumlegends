/** A match as it can be seen now: of what has not happened yet, only who attacks next ever leaves the server. */
import type pg from "pg";
import type { ClubBadge, Match, MatchPlayer, MatchSide } from "../api.ts";
import { withCrest } from "../clubs/read.ts";
import type { Lineup, PlayedMatch } from "../game/match.ts";
import { schedule } from "../game/schedule.ts";
import type { Look } from "../look.ts";
import { oldestKept } from "./clean.ts";

interface Row {
  id: number;
  kick_off: Date;
  ends_at: Date;
  home_club: ClubBadge;
  away_club: ClubBadge;
  home: Lineup;
  away: Lineup;
  result: PlayedMatch;
  /** Empty for a friendly. */
  level: number | null;
  division: number | null;
  round: number | null;
  /** Empty for those who did not play. */
  side: "home" | "away" | null;
  place: number | null;
  coins: number | null;
  popularity: number | null;
}

/** Matches played before players had a number: that of their place. */
const sideOf = (club: ClubBadge, { players }: Lineup): MatchSide =>
  ({ club: withCrest(club), players: players.map(({ name, number, position }, place) => ({ name, number: number ?? place + 1, position })) });

function show(row: Row, now: Date): Match {
  const { result } = row;
  const kickOff = row.kick_off.getTime();
  const times = schedule(result.moments.map(({ minute }) => minute), (row.ends_at.getTime() - kickOff) / 1000);
  const at = (seconds: number) => Math.ceil(kickOff + seconds * 1000);
  const happened = (time: number) => time <= now.getTime();
  const over = happened(row.ends_at.getTime());
  const moments = result.moments.filter((_, index) => happened(at(times.moments[index]!)));
  const goals = (side: "home" | "away") => moments.filter((moment) => moment.side === side && moment.action === "goal").length;
  const next = [...times.moments, times.halfTime].map(at).concat(row.ends_at.getTime()).filter((time) => !happened(time));
  const coming = result.moments[moments.length];
  return {
    id: row.id,
    now: now.toISOString(),
    kickOff: row.kick_off.toISOString(),
    endsAt: row.ends_at.toISOString(),
    home: sideOf(row.home_club, row.home),
    away: sideOf(row.away_club, row.away),
    league: row.level !== null && row.division !== null && row.round !== null ? { level: row.level, division: row.division, round: row.round + 1 } : null,
    you: row.side !== null && row.place !== null ? { side: row.side, place: row.place } : null,
    score: [goals("home"), goals("away")],
    opening: result.opening,
    halfTime: happened(at(times.halfTime)) ? result.halfTime : null,
    moments,
    nextAt: over ? null : new Date(Math.min(...next)).toISOString(),
    next: coming && !over ? { side: coming.side, actor: coming.actor, ...(coming.kind && { kind: coming.kind }), ...(coming.foul && { foul: coming.foul }), at: new Date(at(times.moments[moments.length]!)).toISOString() } : null,
    end: over ? {
      line: result.final,
      grades: result.grades,
      possession: result.possession ?? null,
      duels: result.duels ?? null,
      reward: row.coins !== null && row.popularity !== null ? { coins: row.coins, popularity: row.popularity } : null,
    } : null,
  };
}

/** Gives their face to the real players of a match. */
async function draw(pool: pg.Pool, match: Match): Promise<Match> {
  const { rows } = await pool.query<{ side: "home" | "away"; place: number; look: Look }>(
    `SELECT side, place, look FROM match_players m JOIN players p USING (account_id) WHERE match_id = $1`, [match.id]);
  const drawn = (side: "home" | "away", player: MatchPlayer, place: number): MatchPlayer => {
    const row = rows.find((one) => one.side === side && one.place === place);
    return row ? { ...player, drawn: { look: row.look } } : player;
  };
  const sideOf = (side: "home" | "away"): MatchSide =>
    ({ ...match[side], players: match[side].players.map((player, place) => drawn(side, player, place)) });
  return { ...match, home: sideOf("home"), away: sideOf("away") };
}

/** One match, or the latest one of this player. Null when it does not exist, has not started or is too old. */
export async function readMatch(pool: pg.Pool, accountId: number, id: number | "latest", now: Date): Promise<Match | null> {
  const { rows: [row] } = await pool.query<Row>(
    `SELECT m.id, kick_off, ends_at, home_club, away_club, home, away, result, level, division, round, side, place, coins, popularity
     FROM matches m LEFT JOIN match_players p ON p.match_id = m.id AND p.account_id = $1
     WHERE kick_off <= $2 AND kick_off >= $3 AND ${id === "latest" ? "p.account_id IS NOT NULL" : "m.id = $4"}
     ORDER BY kick_off DESC, m.id DESC LIMIT 1`,
    [accountId, now, oldestKept(now), ...(id === "latest" ? [] : [id])]);
  if (!row) return null;
  return draw(pool, show(row, now));
}
