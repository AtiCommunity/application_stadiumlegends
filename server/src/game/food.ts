import { FOODS, type Dish, type Drink, type Food } from "../content/foods.ts";
import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";
import { pick } from "./shop.ts";
import { SKILL_OF, type Skills } from "./skills.ts";

const { dishes, drinks, items } = SETTINGS.food;

/** The points that a dish adds to its skill, for good. */
export const dishPoints = ({ level }: Dish): number => dishes.points[level];

/** What a drink adds: 0.1 is 10% more, or 10% less time. */
export const drinkBonus = ({ kind, level }: Drink): number => drinks.byLevel[level][kind];

/** In coins. A dish costs more with every point already bought in the skill it improves: `eaten`. */
export function foodPrice(food: Food, position: Position, eaten: Partial<Skills>): number {
  if (food.kind !== "dish") return drinks.byLevel[food.level].price;
  return Math.round(dishes.price * dishPoints(food) * dishes.priceGrowth ** (eaten[SKILL_OF[position][food.trait]] ?? 0));
}

/** What a player of this level may buy. The better version of a food takes the place of the plain one. */
const sold = (level: number): string[] => {
  const known = Object.entries(FOODS).filter(([, food]) => food.level <= level);
  const does = (food: Food) => `${food.kind} ${"trait" in food ? food.trait : ""}`;
  return known.filter(([, food]) => !known.some(([, other]) => other.level > food.level && does(other) === does(food))).map(([id]) => id);
};

/** What the snack bar offers for a while. Those `seen` a moment ago come back only when there are not enough others. */
export const drawSnacks = (random: () => number, { level, seen = [] }: { level: number; seen?: readonly string[] }): string[] =>
  pick(random, sold(level), { count: items, seen });
