import { ITEMS } from "../content/items.ts";
import { SETTINGS } from "./settings.ts";
import { SKILLS, type Skill, type Skills } from "./skills.ts";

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
  skills: readonly [Skill] | readonly [Skill, Skill];
}

export function itemBonus({ level, rarity, skills: [first, second] }: Item): Partial<Skills> {
  const { bonusPerLevel, dodgyBonus } = SETTINGS.gear;
  const total = Math.ceil(bonusPerLevel * level * (rarity === "dodgy" ? 1 + dodgyBonus : 1));
  return second ? { [first]: Math.ceil(total / 2), [second]: Math.floor(total / 2) } : { [first]: total };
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

/** Skills with the bonuses of what is worn. */
export function totalSkills(skills: Skills, outfit: Outfit): Skills {
  const total = { ...skills };
  for (const id of Object.values(outfit)) {
    const item = ITEMS[id];
    if (!item) continue;
    const bonus = itemBonus(item);
    for (const skill of SKILLS) total[skill] += bonus[skill] ?? 0;
  }
  return total;
}
