import { SETTINGS } from "./settings.ts";

/** How a club plays, from the first that it knows to the last. The site reads it too. */
export const TACTICS = ["balanced", "defensive", "attacking", "possession", "counter", "total"] as const;
export type Tactic = (typeof TACTICS)[number];

/** The level of the coach from which the club knows this tactic. */
export const coachFor = (tactic: Tactic): number => SETTINGS.match.tactics[tactic].coach;

export const knownTactics = (coach: number): Tactic[] => TACTICS.filter((tactic) => coachFor(tactic) <= coach);
