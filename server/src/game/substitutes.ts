/** Who fills the empty places of a club. */
import { SETTINGS } from "./settings.ts";
import { STARTING_SKILLS } from "./skills.ts";
import { strength } from "./strength.ts";

export const BEGINNER = strength(STARTING_SKILLS, "forward", null);

/** What training with the best member, whose talent this is, brings to anyone who fills a place. Null: no active member. */
export const sharedLevel = (best: number | null): number => Math.floor((best ?? 0) * SETTINGS.club.substitutes);

/**
 * What a substitute of a club run by players is worth, never less than a beginner.
 * Following the best one rather than the average, nobody who joins makes the other substitutes weaker.
 */
export const substituteLevel = (best: number | null): number => Math.max(BEGINNER, sharedLevel(best));
