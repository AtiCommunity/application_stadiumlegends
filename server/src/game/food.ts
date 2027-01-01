import type { Food } from "../content/foods.ts";
import { SETTINGS } from "./settings.ts";

/** What a food costs, in coins, and what it adds to its skill: 0.1 is 10% more. */
export const foodEffect = ({ level }: Food): { price: number; bonus: number } => SETTINGS.food.byLevel[level];
