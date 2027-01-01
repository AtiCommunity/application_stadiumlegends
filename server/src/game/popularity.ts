import { SETTINGS } from "./settings.ts";

export const popularityLevel = (points: number): number =>
  SETTINGS.popularity.filter((needed) => points >= needed).length;
