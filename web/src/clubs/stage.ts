import { SETTINGS } from "../../../server/src/game/settings.ts";

/** The first level of each look. */
const STEPS = [0, 1, 5, 10, 15, 20] as const;

/** Which of the six looks a level of an upgrade shows, from 0. */
export const stageOf = (level: number): number => STEPS.findLastIndex((step) => level >= step);

/** How many levels there are since the look began. */
export const sinceLook = (level: number): number => level - STEPS[stageOf(level)]!;

/** How far the level is on the way to the next look: from 0 to less than 1, and 1 at the last level. */
export function towardsNext(level: number): number {
  if (level >= SETTINGS.club.upgrades.maxLevel) return 1;
  const stage = stageOf(level);
  return sinceLook(level) / (STEPS[stage + 1]! - STEPS[stage]!);
}
