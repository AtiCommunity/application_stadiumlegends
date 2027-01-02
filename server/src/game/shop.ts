import { ITEMS } from "../content/items.ts";
import { itemPrice } from "./gear.ts";
import { SETTINGS } from "./settings.ts";

const SPAN = SETTINGS.shop.hours * 3_600_000;

/** When the shop changes next, if it was to change at `until`: a player who comes back late finds the same hours. */
export const renewalAfter = (until: Date, now: Date): Date =>
  new Date(until.getTime() + (Math.floor((now.getTime() - until.getTime()) / SPAN) + 1) * SPAN);

/** `count` of these, drawn among the first `choice` of them. Those just `seen` only fill the places left. */
export function pick(
  random: () => number, ids: readonly string[], { count, choice = ids.length, seen }: { count: number; choice?: number; seen: readonly string[] },
): string[] {
  const draw = (among: string[], most: number) => {
    const left = among.slice(0, choice);
    return Array.from({ length: Math.min(most, left.length) }, () => left.splice(Math.floor(random() * left.length), 1)[0]!);
  };
  const others = draw(ids.filter((id) => !seen.includes(id)), count);
  return [...others, ...draw(ids.filter((id) => seen.includes(id)), count - others.length)];
}

const allowed = (level: number, without: readonly string[]) => Object.entries(ITEMS).filter(([id, item]) => item.level <= level && !without.includes(id));

/** What a job leaves to the player by chance, among all that is sold for coins at their level. Nothing that they own or that is in their shop. */
export function findAtWork(random: () => number, { level, hours, without }: { level: number; hours: number; without: readonly string[] }): string | null {
  if (random() >= SETTINGS.jobs.clothesPerHour * hours) return null;
  const ids = allowed(level, without).filter(([, item]) => itemPrice(item) !== null).map(([id]) => id);
  return pick(random, ids, { count: 1, seen: [] })[0] ?? null;
}

/**
 * What the shop offers for a while: some of the best ones that the player may buy and does not own.
 * Those `seen` a moment ago come back only when there are not enough others. By chance, a legendary one is among them.
 */
export function drawShop(random: () => number, { level, owned, seen = [] }: { level: number; owned: readonly string[]; seen?: readonly string[] }): string[] {
  const { items, choice } = SETTINGS.shop;
  const there = allowed(level, owned);
  const sold = there.filter(([, item]) => itemPrice(item) !== null).toSorted(([, a], [, b]) => b.level - a.level).map(([id]) => id);
  const rare = there.filter(([id, item]) => itemPrice(item) === null && !seen.includes(id)).map(([id]) => id);
  const legendary = random() < SETTINGS.gear.legendaryChance ? pick(random, rare, { count: 1, seen }) : [];
  const drawn = pick(random, sold, { count: items - legendary.length, choice, seen });
  return drawn.toSpliced(Math.floor(random() * (drawn.length + 1)), 0, ...legendary);
}
