import { ITEMS } from "../content/items.ts";
import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";
import { SKILL_OF, type Skills, type Trait } from "./skills.ts";

export const SLOTS = ["head", "shirt", "shorts", "socks", "boots", "gloves", "accessory"] as const;
export type Slot = (typeof SLOTS)[number];
/** The item worn in each slot. */
export type Outfit = Partial<Record<Slot, string>>;

export interface Item {
  slot: Slot;
  /** Popularity level needed to buy it. */
  level: number;
  rarity: "plain" | "dodgy" | "legendary";
  /** One or two. The first one gets the odd point. */
  traits: readonly [Trait] | readonly [Trait, Trait];
}

/** What an item adds to the skills of this position. */
export function itemBonus({ level, rarity, traits: [first, second] }: Item, position: Position): Partial<Skills> {
  const { bonusPerLevel, dodgyBonus } = SETTINGS.gear;
  const total = Math.ceil(bonusPerLevel * level * (rarity === "dodgy" ? 1 + dodgyBonus : 1));
  const skill = SKILL_OF[position];
  return second ? { [skill[first]]: Math.ceil(total / 2), [skill[second]]: Math.floor(total / 2) } : { [skill[first]]: total };
}

/** In coins. Null for a legendary item, which is never sold for coins. */
export function itemPrice({ level, rarity }: Item): number | null {
  const { basePrice, priceGrowth } = SETTINGS.gear;
  return rarity === "legendary" ? null : Math.round(basePrice * priceGrowth ** (level - 1) / 10) * 10;
}

/** What the shop gives back, in coins. Null for a legendary item. */
export function resalePrice(item: Item): number | null {
  const price = itemPrice(item);
  return price === null ? null : Math.floor(price * SETTINGS.gear.resale);
}

/** What is worn among these items. Those that left the game are skipped. */
export const outfitOf = (worn: readonly string[]): Outfit =>
  Object.fromEntries(worn.flatMap((id) => (Object.hasOwn(ITEMS, id) ? [[ITEMS[id]!.slot, id]] : [])));

/** Skills with the bonuses of what is worn, in this position. */
export function totalSkills(skills: Skills, outfit: Outfit, position: Position): Skills {
  const total = { ...skills };
  for (const id of Object.values(outfit)) {
    const item = ITEMS[id];
    if (!item) continue;
    for (const [skill, points] of Object.entries(itemBonus(item, position))) total[skill as keyof Skills] += points;
  }
  return total;
}
