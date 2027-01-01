/** What players receive for coming back every day. The site shows the same week. */
import { dayAfter } from "./day.ts";
import { SETTINGS } from "./settings.ts";

/** How many days in a row make a whole week of gifts. */
export const STREAK = 7;

/** How many days in a row this visit makes. Null when the day is already counted. */
export function nextStreak(lastDay: string, streak: number, today: string): number | null {
  if (lastDay === today) return null;
  return lastDay !== "" && dayAfter(lastDay, 1) === today && streak < STREAK ? streak + 1 : 1;
}

export type DailyGift = { kind: "coins" | "stars"; amount: number } | { kind: "food" };

/** The gift of a day, from 1 to 7. */
export function dailyGift(day: number): DailyGift {
  const { coins, stars } = SETTINGS.daily;
  if (day <= coins.length) return { kind: "coins", amount: coins[day - 1]! };
  return day > STREAK - stars.length ? { kind: "stars", amount: stars[day - 1 - STREAK + stars.length]! } : { kind: "food" };
}
