/** Plays a match and keeps it, with what it brings to its real players. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { copyOf } from "../clubs/read.ts";
import { fictionalName } from "../content/names.ts";
import type { Levels } from "../game/club.ts";
import { matchReward } from "../game/grades.ts";
import { FORMATION } from "../game/formation.ts";
import { playMatch } from "../game/match.ts";
import { createRandom } from "../game/random.ts";

/** One side: who plays in each place of the formation, and how strong anyone else is. */
export interface Team {
  club: ClubBadge;
  levels?: Levels;
  players: ({ accountId: number; name: string; strength: number } | null)[];
  substitute(random: () => number): number;
}

export async function saveMatch(
  client: pg.PoolClient,
  teams: [Team, Team],
  { kind, kickOff, seconds }: { kind: "welcome" | "friendly"; kickOff: Date; seconds: number },
): Promise<number> {
  // Nobody can guess these seeds, so nobody can work out the score in advance.
  const random = createRandom(randomUUID());
  const names = new Set(teams.flatMap(({ players }) => players.flatMap((player) => player?.name ?? [])));
  const newName = (): string => {
    const name = fictionalName(random);
    if (names.has(name)) return newName();
    names.add(name);
    return name;
  };
  const lineup = ({ players, substitute }: Team) => ({
    players: FORMATION.map((position, place) => {
      const player = players[place];
      return player ? { name: player.name, position, strength: player.strength } : { name: newName(), position, strength: Math.round(substitute(random)) };
    }),
  });
  const [home, away] = [lineup(teams[0]), lineup(teams[1])];
  const result = playMatch(home, away, randomUUID());

  const { rows: [match] } = await client.query<{ id: number }>(
    `INSERT INTO matches (kind, kick_off, ends_at, home_club, away_club, home, away, result) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [kind, kickOff, new Date(kickOff.getTime() + seconds * 1000), copyOf(teams[0].club), copyOf(teams[1].club), home, away, result]);
  const real = teams.flatMap(({ players, levels }, team) => {
    const lead = (result.score[0] - result.score[1]) * (team === 0 ? 1 : -1);
    return players.flatMap((player, place) => (player ? [{
      accountId: player.accountId, side: team === 0 ? "home" : "away", place,
      ...matchReward(result.grades[team === 0 ? 0 : 1][place]!, lead > 0 ? "win" : lead < 0 ? "loss" : "draw", levels),
    }] : []));
  });
  await client.query(
    `INSERT INTO match_players (match_id, account_id, side, place, coins, popularity)
     SELECT $1, * FROM unnest($2::bigint[], $3::text[], $4::integer[], $5::integer[], $6::integer[])`,
    [match!.id, real.map((one) => one.accountId), real.map((one) => one.side), real.map((one) => one.place),
      real.map((one) => one.coins), real.map((one) => one.popularity)]);
  return match!.id;
}
