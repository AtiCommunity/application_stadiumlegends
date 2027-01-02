import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";

/** Each name is also a column of `players`. */
export const SKILLS = [
  "long_shots", "close_shots", "clearances", "reflexes", "passing", "dribbling", "tackling", "interceptions", "shooting", "heading", "sprint", "stamina",
] as const;
export type Skill = (typeof SKILLS)[number];
/** A player keeps the skills of every position, and uses five. */
export type Skills = Record<Skill, number>;

export const STARTING_SKILLS = Object.fromEntries(SKILLS.map((skill) => [skill, SETTINGS.startingSkill])) as Skills;

/** The five skills of each position, as players see them in order. */
export const SKILLS_OF: Record<Position, readonly Skill[]> = {
  goalkeeper: ["long_shots", "close_shots", "clearances", "reflexes", "stamina"],
  defender: ["passing", "dribbling", "tackling", "interceptions", "stamina"],
  midfielder: ["shooting", "dribbling", "passing", "interceptions", "stamina"],
  forward: ["shooting", "dribbling", "heading", "sprint", "stamina"],
};

/** What each skill is worth in each position. Every line adds up to 100. */
export const WEIGHTS: Record<Position, Partial<Skills>> = {
  goalkeeper: { long_shots: 5, close_shots: 15, clearances: 10, reflexes: 50, stamina: 20 },
  defender: { passing: 15, dribbling: 5, tackling: 45, interceptions: 15, stamina: 20 },
  midfielder: { shooting: 15, dribbling: 5, passing: 40, interceptions: 15, stamina: 25 },
  forward: { shooting: 50, dribbling: 5, heading: 15, sprint: 10, stamina: 20 },
};

/** What gear and food improve: whoever uses them, it is a skill of their position. */
export type Trait = "finishing" | "vision" | "duel" | "speed" | "stamina";

export const SKILL_OF: Record<Position, Record<Trait, Skill>> = {
  goalkeeper: { finishing: "long_shots", vision: "clearances", duel: "close_shots", speed: "reflexes", stamina: "stamina" },
  defender: { finishing: "dribbling", vision: "passing", duel: "tackling", speed: "interceptions", stamina: "stamina" },
  midfielder: { finishing: "shooting", vision: "passing", duel: "interceptions", speed: "dribbling", stamina: "stamina" },
  forward: { finishing: "shooting", vision: "heading", duel: "dribbling", speed: "sprint", stamina: "stamina" },
};

/** The exact score that the rankings compare: a whole number, 20 times the displayed talent. */
export const talentPoints = (skills: Partial<Skills>, position: Position): number =>
  SKILLS_OF[position].reduce((sum, skill) => sum + (skills[skill] ?? 0) * WEIGHTS[position][skill]!, 0);

/** Whole skills as equal as they can be that show this talent: those of a player of the game, who only has a talent. */
export function evenSkills(shown: number, position: Position): Skills {
  const all = Math.floor(shown / SKILLS_OF[position].length);
  const even = Object.fromEntries(SKILLS.map((skill) => [skill, all])) as Skills;
  const missing = shown * 20 - talentPoints(even, position);
  // One point more in some of them: those that come the closest, from above.
  const better = SKILLS_OF[position].reduce<Skill[][]>((choices, skill) => [...choices, ...choices.map((choice) => [...choice, skill])], [[]])
    .map((skills) => ({ skills, points: skills.reduce((sum, skill) => sum + WEIGHTS[position][skill]!, 0) }))
    .filter(({ points }) => points >= missing).toSorted((a, b) => a.points - b.points)[0]!;
  for (const skill of better.skills) even[skill]++;
  return even;
}

/** The talent as players see it: five equal skills give their plain sum. */
export const talent = (points: number): number => Math.floor(points / 20);
