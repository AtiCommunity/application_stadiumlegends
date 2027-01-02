/** The spin of the day, given once. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { DailyReward, Progress } from "../api.ts";
import { ITEMS } from "../content/items.ts";
import type { Food } from "../content/foods.ts";
import { dayStars, nextStreak, prizeCoins, spinWheel, WHEEL, type Prize } from "../game/daily.ts";
import { gameDay } from "../game/day.ts";
import { foodOf, foodsAt } from "../game/food.ts";
import { grownAt, itemPrice, itemsAt } from "../game/gear.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";
import { move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";
import { drink, eatDish } from "./shop.ts";

/** The day of the week of gifts, and whether its spin is still to come. */
export function showSpin({ visit }: PlayerState, now: Date): Progress["spin"] {
  const next = nextStreak(visit.day, visit.streak, gameDay(now));
  return { day: next ?? visit.streak, ready: next !== null };
}

export async function spin(client: pg.PoolClient, state: PlayerState, now: Date): Promise<DailyReward> {
  const today = gameDay(now);
  const day = nextStreak(state.visit.day, state.visit.streak, today);
  if (day === null) throw new Refusal("already_spun");
  state.visit = { day: today, streak: day };
  const random = createRandom(randomUUID());
  const part = spinWheel(random);
  const bonus = dayStars(day);
  if (bonus > 0) await move(client, state, { currency: "stars", amount: bonus, reason: "daily" }, now);
  return { day, part, bonus, ...await award(client, state, WHEEL[part]!.prize, random, now) };
}

type Won = Omit<DailyReward, "day" | "part" | "bonus">;

const among = <T>(random: () => number, choices: readonly T[]): T | undefined => choices[Math.floor(random() * choices.length)];

/** Gives a prize of the wheel. A player who already owns every item gets what it is worth. */
export async function award(client: pg.PoolClient, state: PlayerState, prize: Prize, random: () => number, now: Date): Promise<Won> {
  const level = popularityLevel(state.popularity);
  const earn = async (currency: "coins" | "stars", amount: number): Promise<Won> => {
    await move(client, state, { currency, amount, reason: "daily" }, now);
    return { [currency]: amount };
  };
  const dress = async (ids: string[], instead: () => Promise<Won>): Promise<Won> => {
    const item = among(random, ids.filter((id) => !state.owned.some((own) => own.item === id)));
    if (item === undefined) return instead();
    state.owned.push({ item, worn: false });
    // It may have been in the shop: nobody buys what they own.
    state.shop.items = state.shop.items.map((sold) => (sold === item ? null : sold));
    await client.query("INSERT INTO owned_items (account_id, item, bought_at) VALUES ($1, $2, $3)", [state.accountId, item, now]);
    return { item: grownAt(item, level) };
  };
  const serve = (wanted: (food: Food) => boolean) => among(random, foodsAt(level).filter(([, food]) => wanted(food)).map(([id]) => id));
  switch (prize) {
    case "coins":
    case "purse":
      return earn("coins", prizeCoins(prize, level));
    case "star":
      return earn("stars", 1);
    case "popularity":
      state.popularity += SETTINGS.daily.popularity;
      return { popularity: SETTINGS.daily.popularity };
    case "dish": {
      // On the house: it does not make the next ones dearer.
      const food = serve(({ kind }) => kind === "dish")!;
      const dish = foodOf(food)!;
      if (dish.kind === "dish") eatDish(state, dish);
      return { food };
    }
    case "drink": {
      // It never replaces another one: when each kind is under way, one of them lasts longer.
      const food = serve((other) => other.kind !== "dish" && !state.drinks[other.kind]) ?? among(random, Object.values(state.drinks))!.id;
      drink(state, food, now);
      return { food };
    }
    case "item":
      return dress(itemsAt(level).filter(([, item]) => itemPrice(item) !== null).map(([id]) => id), () => earn("coins", prizeCoins("purse", level)));
    case "legendary":
      return dress(Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary"), () => earn("stars", SETTINGS.gear.legendaryStars));
  }
}
