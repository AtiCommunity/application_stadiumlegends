/** Energy comes back little by little while the player neither works nor trains. The site counts with it too. */
import { SETTINGS } from "./settings.ts";

const DAY = 86_400_000;
const { energyPerDay } = SETTINGS;
/** How long one point takes to come back. */
export const MS_PER_ENERGY = DAY / energyPerDay;

/** Hides the last digits of the fraction: nine tenths and one tenth make one. */
const clean = (energy: number): number => Math.round(energy * 1e6) / 1e6;

/** What the energy of a given time has become. `busyUntil`: when the activity under way ends, or ended. */
export function energyNow(saved: { energy: number; at: Date }, busyUntil: Date | null, now: Date): number {
  const idleSince = Math.max(saved.at.getTime(), busyUntil?.getTime() ?? 0);
  const back = Math.max(0, now.getTime() - idleSince) / MS_PER_ENERGY;
  return Math.min(energyPerDay, clean(saved.energy + back));
}

/** When an idle player gets their next whole point. Null when there is nothing left to get back. */
export function nextEnergyAt(energy: number, now: Date): Date | null {
  if (energy >= energyPerDay) return null;
  return new Date(now.getTime() + Math.ceil(clean(Math.floor(energy) + 1 - energy) * MS_PER_ENERGY));
}
