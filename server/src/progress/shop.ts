/** The shop and the wardrobe. Every function works on a locked player: see changeState. */
import type pg from "pg";
import type { Shop } from "../api.ts";
import { FOODS } from "../content/foods.ts";
import { ITEMS } from "../content/items.ts";
import { foodEffect } from "../game/food.ts";
import { itemPrice, resalePrice } from "../game/gear.ts";
import { legendaryOf } from "../game/weekly.ts";
import { popularityLevel } from "../game/popularity.ts";
import { SETTINGS } from "../game/settings.ts";
import { move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

const HOUR = 3_600_000;

export function showShop({ shopItems, owned, food }: PlayerState, now: Date): Shop {
  const { item, until } = legendaryOf(now);
  return { items: shopItems, legendary: { item, until: until.toISOString() }, owned, food: food && { id: food.id, until: food.until.toISOString() } };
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

export async function buy(client: pg.PoolClient, state: PlayerState, item: string, now: Date): Promise<void> {
  const legendary = item === legendaryOf(now).item;
  if (legendary ? ITEMS[item]!.level > popularityLevel(state.popularity) : !state.shopItems.includes(item)) throw new Refusal("not_for_sale");
  if (state.owned.some((own) => own.item === item)) throw new Refusal("already_owned");
  if (legendary) {
    const price = SETTINGS.gear.legendaryStars;
    if (state.stars < price) throw new Refusal("no_stars");
    await move(client, state, { currency: "stars", amount: -price, reason: "item" }, now);
  } else {
    await pay(client, state, itemPrice(ITEMS[item]!)!, "item", now);
  }
  state.owned.push({ item, worn: false });
  await client.query("INSERT INTO owned_items (account_id, item, bought_at) VALUES ($1, $2, $3)", [state.accountId, item, now]);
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

export function eatNow(state: PlayerState, id: string, now: Date): void {
  state.food = { id, until: new Date(now.getTime() + SETTINGS.food.hours * HOUR) };
}

/** Eaten at once, instead of the food whose effect lasts. */
export async function eat(client: pg.PoolClient, state: PlayerState, id: string, now: Date): Promise<void> {
  const food = Object.hasOwn(FOODS, id) ? FOODS[id]! : null;
  if (!food || food.level > popularityLevel(state.popularity)) throw new Refusal("not_for_sale");
  await pay(client, state, foodEffect(food).price, "food", now);
  eatNow(state, id, now);
}
