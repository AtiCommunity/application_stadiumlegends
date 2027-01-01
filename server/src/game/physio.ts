/** The physio gives energy back for stars. The site says the same before asking. */
import { SETTINGS } from "./settings.ts";

const { energy: GIVEN, stars: PRICE, perDay } = SETTINGS.physio;

/** Why the physio sends the player away. Null: come in. */
export function physioRefusal({ energy, stars, visits }: { energy: number; stars: number; visits: number }): "physio_closed" | "too_fresh" | "no_stars" | null {
  if (visits >= perDay) return "physio_closed";
  // No star is spent on energy that would not fit in the day.
  if (energy + GIVEN > SETTINGS.energyPerDay) return "too_fresh";
  return stars < PRICE ? "no_stars" : null;
}
