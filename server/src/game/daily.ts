/** What players receive for coming back every day: a spin of the wheel. The site shows the same week and the same wheel. */
import { dayAfter } from "./day.ts";
import { payAt } from "./jobs.ts";
import { SETTINGS } from "./settings.ts";

/** How many days in a row make a whole week of gifts. */
export const STREAK = 7;

/** How many days in a row a spin makes today. Null when it has already been used. */
export function nextStreak(lastDay: string, streak: number, today: string): number | null {
  if (lastDay === today) return null;
  return lastDay !== "" && dayAfter(lastDay, 1) === today && streak < STREAK ? streak + 1 : 1;
}

/** The stars that come with the spin of a day, from 1 to 7. */
export function dayStars(day: number): number {
  const { stars } = SETTINGS.daily;
  return stars[day - 1 - STREAK + stars.length] ?? 0;
}

export const WHEEL = SETTINGS.daily.wheel;
export type Prize = (typeof WHEEL)[number]["prize"];

/** Each prize once, the most likely first, with its chances out of 100. */
export const CHANCES: readonly { prize: Prize; chance: number }[] = [...new Set(WHEEL.map(({ prize }) => prize))]
  .map((prize) => ({ prize, chance: WHEEL.filter((part) => part.prize === prize).reduce((sum, { chance }) => sum + chance, 0) }))
  .toSorted((a, b) => b.chance - a.chance);

/** The part of the wheel where it stops. */
export function spinWheel(random: () => number): number {
  let left = random() * WHEEL.reduce((sum, { chance }) => sum + chance, 0);
  return WHEEL.findIndex(({ chance }) => (left -= chance) < 0);
}

/** The coins of a prize for this popularity level, in round numbers. */
export const prizeCoins = (prize: "coins" | "purse", level: number): number =>
  Math.round(SETTINGS.daily.hours[prize] * SETTINGS.jobs.coinsPerHour * payAt(level) / 5) * 5;
