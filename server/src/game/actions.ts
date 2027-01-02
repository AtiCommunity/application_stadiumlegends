/** What each skill does in a match: an action sets the skills of one player against those of another. */
import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";
import { SKILLS_OF, type Skill, type Skills } from "./skills.ts";

/** How an attacker goes past an opponent. */
export const WAYS = ["dribble", "run", "pass"] as const;
export type Way = (typeof WAYS)[number];

/** How a shot leaves. */
export const KINDS = ["close", "long", "header"] as const;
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

type Mix = Partial<Skills>;
const { ways, kinds, control, tired } = SETTINGS.match.skills;

/** What a player is worth in an action, on the scale of a strength. The later it is, the more stamina counts. */
function power(player: Player, mix: Mix, minute: number): number {
  const fresh = (Object.entries(mix) as [Skill, number][]).reduce((sum, [skill, share]) => sum + share * skillOf(player, skill), 0);
  const share = tired * minute / 90;
  return SKILLS_OF[player.position].length * ((1 - share) * fresh + share * skillOf(player, "stamina"));
}

export const goesPast = (player: Player, way: Way, minute: number): number => power(player, ways[way].attack, minute);
export const stops = (player: Player, way: Way, minute: number): number => power(player, ways[way].defend, minute);
export const shoots = (player: Player, kind: Kind, minute: number): number => power(player, kinds[kind].attack, minute);
export const saves = (player: Player, kind: Kind, minute: number): number => power(player, kinds[kind].defend, minute);

/** What a side does with the ball between its chances: its midfield above all, the passes of its defenders, the clearances of its goalkeeper. */
export function controls(players: readonly Player[], minute: number): number {
  let sum = 0;
  for (const { position, weight, mix } of control) {
    const line = players.filter((player) => player.position === position);
    sum += weight * line.reduce((total, player) => total + power(player, mix, minute), 0) / line.length;
  }
  return sum;
}
