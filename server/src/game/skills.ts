import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";

export const SKILLS = ["shooting", "passing", "tackling", "reflexes", "stamina"] as const;
export type Skill = (typeof SKILLS)[number];
export type Skills = Record<Skill, number>;

export const STARTING_SKILLS = Object.fromEntries(SKILLS.map((skill) => [skill, SETTINGS.startingSkill])) as Skills;

/** What each skill is worth in each position. Every line adds up to 100. */
export const WEIGHTS: Record<Position, Skills> = {
  goalkeeper: { shooting: 5, passing: 10, tackling: 15, reflexes: 50, stamina: 20 },
  defender: { shooting: 5, passing: 15, tackling: 45, reflexes: 15, stamina: 20 },
  midfielder: { shooting: 15, passing: 40, tackling: 15, reflexes: 5, stamina: 25 },
  forward: { shooting: 50, passing: 15, tackling: 5, reflexes: 10, stamina: 20 },
};

/** The exact score that the rankings compare: a whole number, 20 times the displayed talent. */
export const talentPoints = (skills: Skills, position: Position): number =>
  SKILLS.reduce((sum, skill) => sum + skills[skill] * WEIGHTS[position][skill], 0);

/** The talent as players see it: five equal skills give their plain sum. */
export const talent = (points: number): number => Math.floor(points / 20);
