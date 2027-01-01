import { ITEMS } from "../content/items.ts";
import { itemPrice } from "./gear.ts";
import { SETTINGS } from "./settings.ts";

/** The items of the day: some of the best ones that the player may buy and does not own. */
export function drawShop(random: () => number, { level, owned }: { level: number; owned: readonly string[] }): string[] {
  const { itemsPerDay, choice } = SETTINGS.shop;
  const left = Object.entries(ITEMS)
    .filter(([id, item]) => itemPrice(item) !== null && item.level <= level && !owned.includes(id))
    .toSorted(([, a], [, b]) => b.level - a.level)
    .slice(0, choice)
    .map(([id]) => id);
  return Array.from({ length: Math.min(itemsPerDay, left.length) }, () => left.splice(Math.floor(random() * left.length), 1)[0]!);
}
