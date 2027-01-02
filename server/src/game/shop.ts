import { ITEMS } from "../content/items.ts";
import { itemPrice } from "./gear.ts";
import { SETTINGS } from "./settings.ts";

const SPAN = SETTINGS.shop.hours * 3_600_000;

/** When the shop changes next, if it was to change at `until`: a player who comes back late finds the same hours. */
export const renewalAfter = (until: Date, now: Date): Date =>
  new Date(until.getTime() + (Math.floor((now.getTime() - until.getTime()) / SPAN) + 1) * SPAN);

/**
 * What the shop offers for a while: some of the best ones that the player may buy and does not own.
 * Those `seen` a moment ago come back only when there are not enough others.
 */
export function drawShop(random: () => number, { level, owned, seen = [] }: { level: number; owned: readonly string[]; seen?: readonly string[] }): string[] {
  const { items, choice } = SETTINGS.shop;
  const sold = Object.entries(ITEMS)
    .filter(([id, item]) => itemPrice(item) !== null && item.level <= level && !owned.includes(id))
    .toSorted(([, a], [, b]) => b.level - a.level)
    .map(([id]) => id);
  const draw = (ids: string[], count: number) => {
    const left = ids.slice(0, choice);
    return Array.from({ length: Math.min(count, left.length) }, () => left.splice(Math.floor(random() * left.length), 1)[0]!);
  };
  const others = draw(sold.filter((id) => !seen.includes(id)), items);
  return [...others, ...draw(sold.filter((id) => seen.includes(id)), items - others.length)];
}
