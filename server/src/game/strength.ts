import type { Food } from "../content/foods.ts";
import type { Position } from "../look.ts";
import { foodEffect } from "./food.ts";
import { talentPoints, type Skills } from "./skills.ts";

/** What a player is worth in a match, in the position played. `skills` include the gear, `food` is the one still active. */
export const strength = (skills: Skills, position: Position, food: Food | null): number =>
  talentPoints(food ? { ...skills, [food.skill]: skills[food.skill] * (1 + foodEffect(food).bonus) } : skills, position) / 20;
