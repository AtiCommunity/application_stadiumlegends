import { SETTINGS } from "./settings.ts";

/** What is left today of the energy saved on a given day. */
export const energyLeft = (saved: { energy: number; day: string }, today: string): number =>
  saved.day === today ? saved.energy : SETTINGS.energyPerDay;
