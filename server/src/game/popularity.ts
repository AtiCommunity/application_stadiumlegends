import { SETTINGS } from "./settings.ts";

const { first, step } = SETTINGS.popularity;

/** The points needed to reach a level. There is always another one. */
export function popularityNeeded(level: number): number {
  const beyond = level - first.length;
  if (beyond <= 0) return first[level - 1]!;
  const last = first.at(-1)!;
  return last + beyond * (last - first.at(-2)!) + step * beyond * (beyond + 1) / 2;
}

export function popularityLevel(points: number): number {
  let level = 1;
  while (points >= popularityNeeded(level + 1)) level++;
  return level;
}
