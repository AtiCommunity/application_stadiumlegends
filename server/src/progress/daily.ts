/** The gift of the day, given once. */
import type pg from "pg";
import type { DailyReward } from "../api.ts";
import type { Dish } from "../content/foods.ts";
import { dailyGift, nextStreak } from "../game/daily.ts";
import { gameDay } from "../game/day.ts";
import { popularityLevel } from "../game/popularity.ts";
import { foodsAt } from "../game/food.ts";
import { createRandom } from "../game/random.ts";
import { move, type PlayerState } from "./player.ts";
import { eatDish } from "./shop.ts";

export const isGiftWaiting = ({ visit }: PlayerState, now: Date): boolean => visit.day !== gameDay(now);

/** Null when the player has already had it today. */
export async function giveDaily(client: pg.PoolClient, state: PlayerState, now: Date): Promise<DailyReward | null> {
  const today = gameDay(now);
  const day = nextStreak(state.visit.day, state.visit.streak, today);
  if (day === null) return null;
  state.visit = { day: today, streak: day };
  const gift = dailyGift(day);
  if (gift.kind === "food") return { day, food: offer(state, today) };
  await move(client, state, { currency: gift.kind, amount: gift.amount, reason: "daily" }, now);
  return gift.kind === "coins" ? { day, coins: gift.amount } : { day, stars: gift.amount };
}

/** A dish on the house: it does not make the next ones dearer. */
function offer(state: PlayerState, today: string): string {
  const level = popularityLevel(state.popularity);
  const menu = foodsAt(level).filter((entry): entry is [string, Dish] => entry[1].kind === "dish");
  const [id, dish] = menu[Math.floor(createRandom(`${state.accountId}:${today}:food`)() * menu.length)]!;
  eatDish(state, dish);
  return id;
}
