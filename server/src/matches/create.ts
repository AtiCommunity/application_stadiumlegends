/** Plays a match and keeps it, with what it brings to its real players. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { copyOf } from "../clubs/read.ts";
import { fictionalName } from "../content/names.ts";
import { clubBonus } from "../game/club.ts";
import { matchReward } from "../game/grades.ts";
import { numberSide } from "../game/numbers.ts";
import { FORMATIONS, type Formation } from "../game/formation.ts";
import { playMatch } from "../game/match.ts";
import { createRandom } from "../game/random.ts";
import { SKILLS, type Skills } from "../game/skills.ts";
import type { Styles } from "../game/styles.ts";
import type { Tactic } from "../game/tactics.ts";

/** One side: who plays in each place of the formation, and how strong anyone else is. */
export interface Team {
  club: ClubBadge;
  /** The level of its stadium, which only counts at home. */
  stadium?: number;
  formation: Formation;
  tactic: Tactic;
  /** Without an account: a player of a club run by the game, whose skills are all equal. */
  players: ({ accountId: number | null; name: string; strength: number; skills?: Skills; styles?: Styles } | null)[];
  substitute(random: () => number): number;
}

export async function saveMatch(
  client: pg.PoolClient,
  teams: [Team, Team],
  { kind, kickOff, seconds, league }: { kickOff: Date; seconds: number } & (
    { kind: "welcome" | "friendly"; league?: never } | { kind: "league"; league: { level: number; division: number; round: number; slots: [number, number] } }),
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
  const { rows: members } = await client.query<{ account_id: number; club_id: number; number: number }>(
    // The clubs are found first: joined to its own members, this table may be read once for each of them while its statistics are late.
    "SELECT account_id, club_id, number FROM club_members WHERE club_id = ANY (ARRAY(SELECT club_id FROM club_members WHERE account_id = ANY ($1)))",
    [teams.flatMap(({ players }) => players.flatMap((player) => player?.accountId ?? []))]);
  const numbersOf = ({ formation, players }: Team): number[] => {
    const own = FORMATIONS[formation].map((_, place) => members.find((member) => member.account_id === players[place]?.accountId));
    const club = own.find((member) => member)?.club_id;
    return numberSide(own.map((member) => member?.number ?? null), members.flatMap((member) => (member.club_id === club ? [member.number] : [])));
  };
  const lineup = (team: Team, advantage: number) => {
    const { formation, tactic, players, substitute } = team;
    const numbers = numbersOf(team);
    const shown = FORMATIONS[formation].map((position, place) => {
      const player = players[place];
      const { name, strength, skills, styles } = player ?? { name: newName(), strength: Math.round(substitute(random)), skills: undefined, styles: undefined };
      const better = skills && Object.fromEntries(SKILLS.map((skill) => [skill, skills[skill] * (1 + advantage)])) as Skills;
      return { name, number: numbers[place]!, position, strength: strength * (1 + advantage), ...better && { skills: better }, ...styles };
    });
    return { tactic, players: shown };
  };
  const [home, away] = [lineup(teams[0], clubBonus("stadium", teams[0].stadium ?? 0)), lineup(teams[1], 0)];
  const result = playMatch(home, away, randomUUID());

  const { rows: [match] } = await client.query<{ id: number }>(
    `INSERT INTO matches (kind, kick_off, ends_at, home_club, away_club, home, away, result, level, division, round, home_slot, away_slot)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
    [kind, kickOff, new Date(kickOff.getTime() + seconds * 1000), copyOf(teams[0].club), copyOf(teams[1].club), home, away, result,
      league?.level, league?.division, league?.round, league?.slots[0], league?.slots[1]]);
  const real = teams.flatMap(({ players }, team) => {
    const lead = (result.score[0] - result.score[1]) * (team === 0 ? 1 : -1);
    return players.flatMap((player, place) => (player?.accountId ? [{
      accountId: player.accountId, side: team === 0 ? "home" : "away", place,
      ...matchReward(result.grades[team === 0 ? 0 : 1][place]!, lead > 0 ? "win" : lead < 0 ? "loss" : "draw"),
    }] : []));
  });
  if (real.length === 0) return match!.id;
  await client.query(
    `INSERT INTO match_players (match_id, account_id, side, place, coins, popularity)
     SELECT $1, * FROM unnest($2::bigint[], $3::text[], $4::integer[], $5::integer[], $6::integer[])`,
    [match!.id, real.map((one) => one.accountId), real.map((one) => one.side), real.map((one) => one.place),
      real.map((one) => one.coins), real.map((one) => one.popularity)]);
  return match!.id;
}
