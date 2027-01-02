/** What each skill does in a match: an action sets the skills of one player against those of another. */
import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";
import { SKILLS_OF, type Skill, type Skills } from "./skills.ts";

/** How an attacker goes past an opponent. */
export const WAYS = ["dribble", "run", "pass"] as const;
export type Way = (typeof WAYS)[number];

/** How a shot leaves. A goalkeeper may also shoot from home, over everybody. An empty goal is the one that a goalkeeper left. */
export const KINDS = ["close", "long", "header", "clearance", "empty"] as const;
export type Kind = (typeof KINDS)[number];

/** Every action is open to everybody. Whoever lacks a skill among the five of their position uses the closest one. */
const CLOSEST: Record<Position, Partial<Record<Skill, Skill>>> = {
  goalkeeper: { shooting: "clearances", passing: "clearances", heading: "close_shots", tackling: "close_shots", dribbling: "reflexes", interceptions: "reflexes", sprint: "reflexes" },
  defender: { shooting: "passing", heading: "tackling", sprint: "interceptions" },
  midfielder: { heading: "shooting", tackling: "interceptions", sprint: "dribbling" },
  forward: { passing: "dribbling", tackling: "heading", interceptions: "sprint" },
};

export interface Player {
  position: Position;
  strength: number;
  /** Missing for the players of the game: theirs are all equal. */
  skills?: Skills;
}

/** What a player has of a skill. One learnt in another position is not forgotten. */
export function skillOf({ position, strength, skills }: Player, skill: Skill): number {
  // Five equal skills give this strength.
  if (!skills) return strength / SKILLS_OF[position].length;
  const closest = CLOSEST[position][skill];
  return closest ? Math.max(skills[skill], skills[closest]) : skills[skill];
}

type Mix = readonly (readonly [skill: Skill, share: number])[];
const { control, tired } = SETTINGS.match.skills;
// Read once: a match asks for them hundreds of times.
const mixOf = (shares: Partial<Skills>) => Object.entries(shares) as unknown as Mix;
const bothOf = <T extends string>(names: readonly T[], from: Record<T, { attack: Partial<Skills>; defend: Partial<Skills> }>) =>
  Object.fromEntries(names.map((name) => [name, { attack: mixOf(from[name].attack), defend: mixOf(from[name].defend) }])) as Record<T, { attack: Mix; defend: Mix }>;
const ways = bothOf(WAYS, SETTINGS.match.skills.ways);
const kinds = bothOf(KINDS, SETTINGS.match.skills.kinds);
const lines = control.map(({ position, weight, mix }) => ({ position, weight, mix: mixOf(mix) }));

/** What a player has for an action, without the stamina and on the scale of a strength. */
function freshness(player: Player, mix: Mix): number {
  let sum = 0;
  for (const [skill, share] of mix) sum += share * skillOf(player, skill);
  return SKILLS_OF[player.position].length * sum;
}
const staminaOf = (player: Player) => SKILLS_OF[player.position].length * skillOf(player, "stamina");

/** The later it is, the more stamina counts. */
const at = (minute: number, fresh: number, stamina: number) => fresh + (stamina - fresh) * tired * minute / 90;
const power = (player: Player, mix: Mix, minute: number) => at(minute, freshness(player, mix), staminaOf(player));

export const goesPast = (player: Player, way: Way, minute: number): number => power(player, ways[way].attack, minute);
export const stops = (player: Player, way: Way, minute: number): number => power(player, ways[way].defend, minute);
export const shoots = (player: Player, kind: Kind, minute: number): number => power(player, kinds[kind].attack, minute);
export const saves = (player: Player, kind: Kind, minute: number): number => power(player, kinds[kind].defend, minute);

/** What a side does with the ball between its chances, at any minute: its midfield above all, the passes of its defenders, the clearances of its goalkeeper. */
export function controlOf(players: readonly Player[]): (minute: number) => number {
  let fresh = 0;
  let stamina = 0;
  for (const { position, weight, mix } of lines) {
    const line = players.filter((player) => player.position === position);
    for (const player of line) {
      fresh += weight * freshness(player, mix) / line.length;
      stamina += weight * staminaOf(player) / line.length;
    }
  }
  return (minute) => at(minute, fresh, stamina);
}
