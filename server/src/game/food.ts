import { FOODS, type Dish, type Drink, type Food } from "../content/foods.ts";
import type { Position } from "../look.ts";
import { modelOf } from "./gear.ts";
import { payAt } from "./jobs.ts";
import { SETTINGS } from "./settings.ts";
import { pick } from "./shop.ts";
import { SKILL_OF, type Skills } from "./skills.ts";

const { dishes, drinks, items } = SETTINGS.food;

/** What can be bought under this identifier: like the items, the dishes come back better. Null for what left the game. */
export function foodOf(id: string): Food | null {
  const { model, version } = modelOf(id);
  const food = Object.hasOwn(FOODS, model) ? FOODS[model]! : null;
  if (!food || version === 0) return food;
  return food.kind === "dish" ? { ...food, level: food.level + version * SETTINGS.gear.renewedEvery } : null;
}

/** The points that a dish adds to its skill, for good. */
export const dishPoints = ({ level }: Dish): number =>
  (level === 1 || level === 4 ? dishes.points[level] : Math.round(dishes.pointsPerSquare * level ** 2));

/** What a drink adds: 0.1 is 10% more, or 10% less time. */
export const drinkBonus = ({ kind, level }: Drink): number => drinks.byLevel[level][kind];

/** In coins. A dish costs more with every point already bought in the skill it improves: `eaten`. */
export function foodPrice(food: Food, position: Position, eaten: Partial<Skills>): number {
  if (food.kind !== "dish") return drinks.byLevel[food.level].price;
  const before = eaten[SKILL_OF[position][food.trait]] ?? 0;
  const points = dishPoints(food);
  const plain = dishes.points[4];
  if (points <= plain) return Math.round(dishes.price * points * dishes.priceGrowth ** before);
  // A dish that gives more is as dear as one of two points: what was eaten before counts for as much less, and the price follows the pay.
  return Math.round(dishes.price * plain * payAt(food.level) / payAt(SETTINGS.jobs.steady) * dishes.priceGrowth ** (before * plain / points));
}

/** What a player of this level may buy. The better version of a food takes the place of the plain one. */
export function foodsAt(level: number): [string, Food][] {
  const known = Object.entries(FOODS).filter(([, food]) => food.level <= level).map(([id, food]): [string, Food] => {
    const version = food.kind === "dish" ? Math.floor((level - food.level) / SETTINGS.gear.renewedEvery) : 0;
    return version === 0 ? [id, food] : [`${id}+${version}`, foodOf(`${id}+${version}`)!];
  });
  const does = (food: Food) => `${food.kind} ${"trait" in food ? food.trait : ""}`;
  return known.filter(([, food]) => !known.some(([, other]) => other.level > food.level && does(other) === does(food)));
}

/** What the snack bar offers for a while. Those `seen` a moment ago come back only when there are not enough others. */
export const drawSnacks = (random: () => number, { level, seen = [] }: { level: number; seen?: readonly string[] }): string[] =>
  pick(random, foodsAt(level).map(([id]) => id), { count: items, seen });
