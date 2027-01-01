/** The friendlies of every club: the same kick-off for all, four times a day. */
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { readSquads } from "../clubs/lineup.ts";
import { activeSince } from "../clubs/read.ts";
import { CLUBS } from "../content/clubs.ts";
import { transaction } from "../db/pool.ts";
import type { Levels } from "../game/club.ts";
import { lastKickOff } from "../game/kickoffs.ts";
import { pickLineup } from "../game/lineup.ts";
import { FORMATION } from "../game/formation.ts";
import { SETTINGS } from "../game/settings.ts";
import { STARTING_SKILLS } from "../game/skills.ts";
import { strength } from "../game/strength.ts";
import type { Position } from "../look.ts";
import { saveMatch, type Team } from "./create.ts";

const { fictionalSpread, friendlySeconds, welcomeSeconds } = SETTINGS.match;

const BEGINNER = strength(STARTING_SKILLS, "forward", null);

const pick = <T>(values: readonly T[]): T => values[Math.floor(Math.random() * values.length)]!;

function shuffle<T>(values: T[]): T[] {
  return values.map((value) => ({ value, order: Math.random() })).toSorted((a, b) => a.order - b.order).map(({ value }) => value);
}

/** A player of a club run by the game is worth this, give or take the spread. */
const around = (level: number) => (random: () => number) => level * (1 - fictionalSpread + 2 * fictionalSpread * random());

/** A club run by the game without any real player, other than those. */
function fictionalTeam(except: (string | null)[], level: number): Team {
  const game = pick(Object.keys(CLUBS).filter((id) => !except.includes(id)));
  return { club: { game, side: 1, name: null, crest: null }, players: [], substitute: around(level) };
}

/** The sides of these clubs, as they are now. Clubs without an active member are left out. */
async function readTeams(client: pg.PoolClient, clubIds: number[] | "all", now: Date): Promise<{ teams: Team[]; level: number }> {
  // Locked first, one by one: whoever deletes their account meanwhile waits, or is not selected.
  const { rows: active } = await client.query<{ account_id: number; club_id: number }>(
    `SELECT account_id, club_id FROM players p JOIN club_members USING (account_id) JOIN accounts a ON a.id = p.account_id
     WHERE last_seen_at >= $1 AND ($2::bigint[] IS NULL OR club_id = ANY ($2)) ORDER BY account_id FOR KEY SHARE OF p`,
    [activeSince(now), clubIds === "all" ? null : clubIds]);
  const there = new Set(active.map((row) => row.account_id));
  const ids = [...new Set(active.map((row) => row.club_id))];
  const squads = await readSquads(client, ids, now);
  const { rows: clubs } = await client.query<ClubBadge & Levels & { id: number }>(
    "SELECT id, game, side, name, crest, stadium, coach, manager FROM clubs WHERE id = ANY ($1)", [ids]);

  const all = [...squads.values()].flatMap(({ candidates }) => candidates.map(({ skills, position }) => strength(skills, position, null))).toSorted((a, b) => a - b);
  const level = Math.max(BEGINNER, all[Math.floor(all.length / 2)] ?? 0);
  const teams = clubs.flatMap((club): Team[] => {
    const squad = squads.get(club.id);
    const candidates = squad?.candidates.filter(({ accountId }) => there.has(accountId)) ?? [];
    if (candidates.length === 0) return [];
    const players = pickLineup(candidates, squad!.wishes).map((accountId, place) => {
      const player = candidates.find((one) => one.accountId === accountId);
      return player ? { accountId: player.accountId, name: player.name, strength: strength(player.skills, FORMATION[place] as Position, player.food) } : null;
    });
    return [{ club, levels: club, players, substitute: club.game === null ? () => BEGINNER : around(level) }];
  });
  return { teams, level };
}

/** Plays the latest kick-off, unless it has already been. Answers the number of matches. */
export async function playKickOff(pool: pg.Pool, now: Date): Promise<number> {
  const kickOff = lastKickOff(now);
  return transaction(pool, async (client) => {
    const { rowCount } = await client.query("INSERT INTO kick_offs (at) VALUES ($1) ON CONFLICT DO NOTHING", [kickOff]);
    if (!rowCount) return 0;
    const { teams, level } = await readTeams(client, "all", now);
    const left = shuffle(teams);
    if (left.length % 2 === 1) left.push(fictionalTeam(left.map(({ club }) => club.game), level));
    for (let index = 0; index < left.length; index += 2) {
      await saveMatch(client, [left[index]!, left[index + 1]!], { kind: "friendly", kickOff, seconds: friendlySeconds });
    }
    return left.length / 2;
  });
}

/** One short match at once for a club, in the test mode. */
export async function playNow(client: pg.PoolClient, clubId: number, now: Date): Promise<void> {
  const { teams: [team], level } = await readTeams(client, [clubId], now);
  if (team) await saveMatch(client, [team, fictionalTeam([team.club.game], level)], { kind: "friendly", kickOff: now, seconds: welcomeSeconds });
}

/** The friendly that a new player watches on arrival, among beginners. It starts at once, and ends after a minute. */
export async function startWelcomeMatch(
  client: pg.PoolClient,
  { accountId, nickname, position, club }: { accountId: number; nickname: string; position: Position; club: ClubBadge },
  now: Date,
): Promise<void> {
  const place = FORMATION.indexOf(position);
  const players = FORMATION.map((_, index) => (index === place ? { accountId, name: nickname, strength: BEGINNER } : null));
  await saveMatch(client, [{ club, players, substitute: around(BEGINNER) }, fictionalTeam([club.game], BEGINNER)], { kind: "welcome", kickOff: now, seconds: welcomeSeconds });
}
