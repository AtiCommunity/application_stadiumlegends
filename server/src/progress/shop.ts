/** The shop and the wardrobe. Every function works on a locked player: see changeState. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { Shop } from "../api.ts";
import { FOODS, type Dish } from "../content/foods.ts";
import { ITEMS } from "../content/items.ts";
import { gameDay } from "../game/day.ts";
import { dishPoints, drawSnacks, foodPrice } from "../game/food.ts";
import { SKILL_OF } from "../game/skills.ts";
import { itemPrice, resalePrice } from "../game/gear.ts";
import { legendaryOf } from "../game/weekly.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";
import { drawShop, renewalAfter } from "../game/shop.ts";
import { move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

const HOUR = 3_600_000;

/** What is bought leaves its place empty until the next selection. */
const without = (items: (string | null)[], bought: string) => items.map((item) => (item === bought ? null : item));
const left = (items: (string | null)[]) => items.filter((item) => item !== null);

type Counter = "gear" | "snacks";

const isFree = ({ freeRenewals }: Pick<PlayerState, "freeRenewals">, counter: Counter, now: Date) => freeRenewals[counter] !== gameDay(now);

export function showShop(state: PlayerState, now: Date): Shop {
  const { shop, snacks, owned, drinks, eaten } = state;
  const { item, until } = legendaryOf(now);
  return {
    items: shop.items,
    renewsAt: shop.until.toISOString(),
    freeRenewal: isFree(state, "gear", now),
    legendary: { item, until: until.toISOString() },
    owned,
    snacks: { items: snacks.items, renewsAt: snacks.until.toISOString(), freeRenewal: isFree(state, "snacks", now) },
    drinks: Object.values(drinks).map(({ id, until }) => ({ id, until: until.toISOString() })),
    eaten,
  };
}

async function pay(client: pg.PoolClient, state: PlayerState, price: number, reason: string, now: Date): Promise<void> {
  if (state.coins < price) throw new Refusal("no_coins");
  await move(client, state, { currency: "coins", amount: -price, reason }, now);
}

function ownedItem(state: PlayerState, item: string) {
  const own = state.owned.find((candidate) => candidate.item === item);
  if (!own) throw new Refusal("not_owned");
  return own;
}

/** What is bought is worn at once. */
export async function buy(client: pg.PoolClient, state: PlayerState, item: string, now: Date): Promise<void> {
  if (state.owned.some((own) => own.item === item)) throw new Refusal("already_owned");
  const legendary = item === legendaryOf(now).item;
  if (legendary ? ITEMS[item]!.level > popularityLevel(state.popularity) : !state.shop.items.includes(item)) throw new Refusal("not_for_sale");
  if (legendary) {
    const price = SETTINGS.gear.legendaryStars;
    if (state.stars < price) throw new Refusal("no_stars");
    await move(client, state, { currency: "stars", amount: -price, reason: "item" }, now);
  } else {
    await pay(client, state, itemPrice(ITEMS[item]!)!, "item", now);
  }
  state.owned.push({ item, worn: false });
  state.shop.items = without(state.shop.items, item);
  await client.query("INSERT INTO owned_items (account_id, item, bought_at) VALUES ($1, $2, $3)", [state.accountId, item, now]);
  await wear(client, state, item, true);
}

/** Other items or snacks at once: free once a day, then for a star. The next ones then come ten hours later. */
export async function renew(client: pg.PoolClient, state: PlayerState, counter: Counter, now: Date): Promise<void> {
  const { renewalStars } = SETTINGS.shop;
  if (isFree(state, counter, now)) {
    state.freeRenewals[counter] = gameDay(now);
    await client.query("UPDATE players SET free_renewals = $2 WHERE account_id = $1", [state.accountId, state.freeRenewals]);
  } else {
    if (state.stars < renewalStars) throw new Refusal("no_stars");
    await move(client, state, { currency: "stars", amount: -renewalStars, reason: "renewal" }, now);
  }
  (counter === "gear" ? restock : restockSnacks)(state, now);
}

/** Draws other items than the present ones, from now on. */
export function restock(state: PlayerState, now: Date): void {
  const items = drawShop(createRandom(randomUUID()), {
    level: popularityLevel(state.popularity), owned: state.owned.map(({ item }) => item), seen: left(state.shop.items),
  });
  state.shop = { items, until: renewalAfter(now, now) };
}

export function restockSnacks(state: PlayerState, now: Date): void {
  const items = drawSnacks(createRandom(randomUUID()), { level: popularityLevel(state.popularity), seen: left(state.snacks.items) });
  state.snacks = { items, until: renewalAfter(now, now) };
}

export async function sell(client: pg.PoolClient, state: PlayerState, item: string, now: Date): Promise<void> {
  const own = ownedItem(state, item);
  const price = resalePrice(ITEMS[item]!);
  if (price === null) throw new Refusal("not_for_sale");
  state.owned = state.owned.filter((other) => other !== own);
  await client.query("DELETE FROM owned_items WHERE account_id = $1 AND item = $2", [state.accountId, item]);
  await move(client, state, { currency: "coins", amount: price, reason: "resale" }, now);
}

/** Puts an item on, instead of the one worn in the same slot, or takes it off. */
export async function wear(client: pg.PoolClient, state: PlayerState, item: string, worn: boolean): Promise<void> {
  const own = ownedItem(state, item);
  const { slot } = ITEMS[item]!;
  for (const other of state.owned) if (ITEMS[other.item]!.slot === slot) other.worn = false;
  own.worn = worn;
  await client.query("UPDATE owned_items SET worn = (item = ANY($2)) WHERE account_id = $1 AND worn <> (item = ANY($2))",
    [state.accountId, state.owned.filter((other) => other.worn).map((other) => other.item)]);
}

/** The points are the player's for good. */
export function eatDish(state: PlayerState, dish: Dish): void {
  state.skills[SKILL_OF[state.position][dish.trait]] += dishPoints(dish);
}

/** A dish gives its points. A drink replaces the one of the same kind, whose effect stops. */
export async function eat(client: pg.PoolClient, state: PlayerState, id: string, now: Date): Promise<void> {
  const food = state.snacks.items.includes(id) ? FOODS[id]! : null;
  if (!food) throw new Refusal("not_for_sale");
  await pay(client, state, foodPrice(food, state.position, state.eaten), "food", now);
  state.snacks.items = without(state.snacks.items, id);
  if (food.kind === "dish") {
    eatDish(state, food);
    const skill = SKILL_OF[state.position][food.trait];
    state.eaten[skill] = (state.eaten[skill] ?? 0) + dishPoints(food);
  } else {
    state.drinks[food.kind] = { id, until: new Date(now.getTime() + SETTINGS.food.drinks.hours * HOUR) };
  }
}
