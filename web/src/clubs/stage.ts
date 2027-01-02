import type { Club } from "../../../server/src/api.ts";
import type { Levels } from "../../../server/src/game/club.ts";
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

/** What the clubs run by the game look like from the first league down, without any donation: as strong as they play. */
const LOOKS_BY_LEAGUE = [65, 35, 15];

/** The levels to draw. Those of a club run by the game only tell what was given to it: its league says more about how grand it is. */
export function shownLevels({ game, league, levels }: Pick<Club, "game" | "league" | "levels">): Levels {
  const least = game === null ? 0 : LOOKS_BY_LEAGUE[(league?.level ?? Infinity) - 1] ?? 0;
  return { stadium: Math.max(levels.stadium, least), coach: Math.max(levels.coach, least), manager: Math.max(levels.manager, least) };
}
