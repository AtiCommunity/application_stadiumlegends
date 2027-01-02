import type { MatchDrink } from "../content/foods.ts";
import type { Position } from "../look.ts";
import { drinkBonus } from "./food.ts";
import { talentPoints, type Skills } from "./skills.ts";

/** What a player is worth in a match, in the position played. `skills` include the gear, `drink` is the one still active. */
export const strength = (skills: Skills, position: Position, drink: MatchDrink | null): number =>
  talentPoints(drink ? { ...skills, [drink.skill]: skills[drink.skill] * (1 + drinkBonus(drink)) } : skills, position) / 20;
