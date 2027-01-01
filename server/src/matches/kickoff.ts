/** What every club plays at the same moment, four times a day: the next round of its league, or a friendly once all are played. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { parisTime } from "../game/day.ts";
import { lastKickOff } from "../game/kickoffs.ts";
import { pairs, ROUNDS, SEASON_HOUR } from "../game/season.ts";
import { SETTINGS } from "../game/settings.ts";
import { lockSeason } from "../leagues/seasons.ts";
import { saveMatch, type Team } from "./create.ts";
import { fictionalTeam, readSides, type Sides } from "./teams.ts";

function shuffle<T>(values: T[]): T[] {
  return values.map((value) => ({ value, order: Math.random() })).toSorted((a, b) => a.order - b.order).map(({ value }) => value);
}

/** Every place of every league meets another one, with or without real players. */
async function playRound(client: pg.PoolClient, round: number, { teams, level }: Sides, kickOff: Date, seconds: number): Promise<number> {
  const { rows } = await client.query<{ level: number; division: number; clubs: (number | null)[] }>(
    "SELECT level, division, array_agg(club_id ORDER BY slot) AS clubs FROM league_places GROUP BY level, division ORDER BY level, division");
  for (const { level: of, division, clubs } of rows) {
    for (const slots of pairs(round)) {
      // A club that closed a moment ago is replaced soon: until then, its place plays too.
      const [home, away] = slots.map((slot) => teams.get(Number(clubs[slot])) ?? fictionalTeam([], level)) as [Team, Team];
      await saveMatch(client, [home, away], { kind: "league", kickOff, seconds, league: { level: of, division, round, slots } });
    }
  }
  return rows.length * pairs(round).length;
}

/** Clubs with an active member, by two. An odd one meets a club without any. */
async function playFriendlies(client: pg.PoolClient, { teams, active, level }: Sides, kickOff: Date, seconds: number): Promise<number> {
  const left = shuffle(active).map((id) => teams.get(id)!);
  if (left.length % 2 === 1) {
    const idle = shuffle([...teams.keys()].filter((id) => !active.includes(id) && teams.get(id)!.club.game !== null))[0];
    left.push(teams.get(idle ?? 0) ?? fictionalTeam(left.map(({ club }) => club.game), level));
  }
  for (let index = 0; index < left.length; index += 2) await saveMatch(client, [left[index]!, left[index + 1]!], { kind: "friendly", kickOff, seconds });
  return left.length / 2;
}

/** The next matches of everybody, now. Answers how many. */
export async function playAll(client: pg.PoolClient, kickOff: Date, now: Date, seconds: number = SETTINGS.match.clubSeconds): Promise<number> {
  const season = await lockSeason(client);
  const sides = await readSides(client, "all", now);
  if (!season || season.rounds >= ROUNDS || kickOff < parisTime(season.startsOn, SEASON_HOUR)) return playFriendlies(client, sides, kickOff, seconds);
  await client.query("UPDATE seasons SET rounds = rounds + 1 WHERE id = $1", [season.id]);
  return playRound(client, season.rounds, sides, kickOff, seconds);
}

/** Plays the latest kick-off, unless it has already been. Answers the number of matches. */
export async function playKickOff(pool: pg.Pool, now: Date): Promise<number> {
  const kickOff = lastKickOff(now);
  return transaction(pool, async (client) => {
    const { rowCount } = await client.query("INSERT INTO kick_offs (at) VALUES ($1) ON CONFLICT DO NOTHING", [kickOff]);
    return rowCount ? playAll(client, kickOff, now) : 0;
  });
}
