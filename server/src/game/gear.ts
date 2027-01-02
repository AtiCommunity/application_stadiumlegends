import { ITEMS } from "../content/items.ts";
import type { Position } from "../look.ts";
import { payAt } from "./jobs.ts";
import { SETTINGS } from "./settings.ts";
import { SKILL_OF, SKILLS_OF, type Skills, type Trait, talentPoints } from "./skills.ts";

export const SLOTS = ["head", "shirt", "shorts", "socks", "boots", "gloves", "accessory"] as const;
export type Slot = (typeof SLOTS)[number];
/** The item worn in each slot. */
export type Outfit = Partial<Record<Slot, string>>;

export interface Item {
  slot: Slot;
  /** Popularity level needed to buy it. */
  level: number;
  rarity: "plain" | "dodgy" | "legendary";
  /** One or two. The first one gets the odd point. None for a legendary item, which improves them all. */
  traits: readonly [] | readonly [Trait] | readonly [Trait, Trait];
}

/** An item that came back better: its first identifier, then how many times. For a legendary item, the level of its owner. */
const VERSION = /^([a-z-]+)\+([1-9]\d{0,3})$/;

/** The item that it was at first, which gives its name and its drawing, and how many times it came back. */
export function modelOf(id: string): { model: string; version: number } {
  const [, model, version] = VERSION.exec(id) ?? [];
  return model === undefined ? { model: id, version: 0 } : { model, version: Number(version) };
}

/** What can be worn under this identifier. Null for what left the game. */
export function itemOf(id: string): Item | null {
  const { model, version } = modelOf(id);
  const item = Object.hasOwn(ITEMS, model) ? ITEMS[model]! : null;
  if (!item || version === 0) return item;
  if (item.rarity === "legendary") return version > item.level ? { ...item, level: version } : null;
  return { ...item, level: item.level + version * SETTINGS.gear.renewedEvery };
}

const isLegendary = (model: string) => Object.hasOwn(ITEMS, model) && ITEMS[model]!.rarity === "legendary";

/** An item as its owner has it at this popularity level: a legendary one grows with them, and never goes below its own level. */
export const grownAt = (id: string, level: number): string => (isLegendary(id) && level > ITEMS[id]!.level ? `${id}+${level}` : id);

/** An item as the player keeps it: a legendary one without the level of its owner. */
export function keptAs(id: string): string {
  const { model } = modelOf(id);
  return isLegendary(model) ? model : id;
}

/** Every item at its best for this popularity level. Legendary ones as they are kept: see grownAt. */
export function itemsAt(level: number): [string, Item][] {
  return Object.entries(ITEMS).filter(([, item]) => item.level <= level).map(([id, item]) => {
    const version = item.rarity === "legendary" ? 0 : Math.floor((level - item.level) / SETTINGS.gear.renewedEvery);
    return version === 0 ? [id, item] : [`${id}+${version}`, itemOf(`${id}+${version}`)!];
  });
}

/** What a legendary item adds to each skill: together, more talent than any other item of its slot would give at this level. */
function legendaryPoints(slot: Slot, level: number, position: Position): number {
  const others = Object.values(ITEMS).filter((item) => item.slot === slot && item.rarity !== "legendary");
  const best = Math.max(...others.map((item) => talentPoints(itemBonus({ ...item, level }, position), position)));
  // One point in every skill is worth 100: see WEIGHTS.
  return Math.ceil(best * (1 + SETTINGS.gear.legendaryBonus) / 100);
}

/** What an item adds to the skills of this position. */
export function itemBonus({ slot, level, rarity, traits: [first, second] }: Item, position: Position): Partial<Skills> {
  if (!first) {
    const points = legendaryPoints(slot, level, position);
    return Object.fromEntries(SKILLS_OF[position].map((skill) => [skill, points]));
  }
  const { bonusPerLevel, dodgyBonus, growsFrom } = SETTINGS.gear;
  // Skills grow like the square of the popularity level: so does the gear, to keep its share.
  const total = Math.ceil(bonusPerLevel * level * Math.max(1, level / growsFrom) * (rarity === "dodgy" ? 1 + dodgyBonus : 1));
  const skill = SKILL_OF[position];
  return second ? { [skill[first]]: Math.ceil(total / 2), [skill[second]]: Math.floor(total / 2) } : { [skill[first]]: total };
}

/** What an item of this level is worth, in coins. Once the pay grows steadily, the price follows it: as many hours of work. */
function worth(level: number): number {
  const { basePrice, priceGrowth } = SETTINGS.gear;
  const { steady } = SETTINGS.jobs;
  const grown = basePrice * priceGrowth ** (Math.min(level, steady) - 1);
  return Math.round(grown * (level > steady ? payAt(level) / payAt(steady) : 1) / 10) * 10;
}

/** In coins. Null for a legendary item, which is paid in stars. */
export const itemPrice = ({ level, rarity }: Item): number | null => (rarity === "legendary" ? null : worth(level));

/** What the shop gives back, always in coins: a legendary item brings as much as another of its level. */
export const resalePrice = ({ level }: Item): number => Math.floor(worth(level) * SETTINGS.gear.resale);

/** What is worn among these items. Those that left the game are skipped. */
export const outfitOf = (worn: readonly string[]): Outfit =>
  Object.fromEntries(worn.flatMap((id) => {
    const item = itemOf(id);
    return item ? [[item.slot, id]] : [];
  }));

/** Skills with the bonuses of what is worn, in this position. */
export function totalSkills(skills: Skills, outfit: Outfit, position: Position): Skills {
  const total = { ...skills };
  for (const id of Object.values(outfit)) {
    const item = itemOf(id);
    if (!item) continue;
    for (const [skill, points] of Object.entries(itemBonus(item, position))) total[skill as keyof Skills] += points;
  }
  return total;
}
