import { SETTINGS } from "./settings.ts";

/**
 * What a fictional player is worth, as a share of the median of the active players: 1 is exactly the median.
 * Each level takes a slice of the whole range. `position` goes from 0, the weakest of the level, to 1.
 */
export function fictionalLevel(level: number, levels: number, position: number): number {
  const { lowest, highest } = SETTINGS.league.fiction;
  return lowest + ((highest - lowest) * (levels - level + position)) / levels;
}
