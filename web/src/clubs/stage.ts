import { SETTINGS } from "../../../server/src/game/settings.ts";

/** An upgrade changes its look this many times on its way to the last level. */
const CHANGES = 10;
const LEVELS_PER_LOOK = SETTINGS.club.upgrades.maxLevel / CHANGES;

/** Which of the eleven looks a level of an upgrade shows, from 0. */
export const stageOf = (level: number): number => Math.min(CHANGES, Math.floor(level / LEVELS_PER_LOOK));

/** How many levels there are since the look began. */
export const sinceLook = (level: number): number => level - stageOf(level) * LEVELS_PER_LOOK;

/** How far the level is on the way to the next look: from 0 to less than 1, and 1 at the last level. */
export const towardsNext = (level: number): number => (stageOf(level) === CHANGES ? 1 : sinceLook(level) / LEVELS_PER_LOOK);
