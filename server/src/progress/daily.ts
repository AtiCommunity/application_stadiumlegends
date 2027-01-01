/** The gift of the day, given once. */
import type pg from "pg";
import type { DailyReward } from "../api.ts";
import { FOODS } from "../content/foods.ts";
import { dailyGift, nextStreak } from "../game/daily.ts";
import { gameDay } from "../game/day.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { move, type PlayerState } from "./player.ts";
import { eatNow } from "./shop.ts";

const DAY = 86_400_000;

export const isGiftWaiting = ({ visit }: PlayerState, now: Date): boolean => visit.day !== gameDay(now);

/** Null when the player has already had it today. */
export async function giveDaily(client: pg.PoolClient, state: PlayerState, now: Date): Promise<DailyReward | null> {
  const today = gameDay(now);
  const day = nextStreak(state.visit.day, state.visit.streak, today);
  if (day === null) return null;
  state.visit = { day: today, streak: day };
  const gift = dailyGift(day);
  if (gift.kind === "food") return { day, food: offer(state, today, now) };
  await move(client, state, { currency: gift.kind, amount: gift.amount, reason: "daily" }, now);
  return gift.kind === "coins" ? { day, coins: gift.amount } : { day, stars: gift.amount };
}

/** A present never spoils a meal: the food under way, if any, lasts a day longer. */
function offer(state: PlayerState, today: string, now: Date): string {
  if (state.food) {
    state.food.until = new Date(state.food.until.getTime() + DAY);
    return state.food.id;
  }
  const level = popularityLevel(state.popularity);
  const menu = Object.keys(FOODS).filter((id) => FOODS[id]!.level <= level);
  const id = menu[Math.floor(createRandom(`${state.accountId}:${today}:food`)() * menu.length)]!;
  eatNow(state, id, now);
  return id;
}
