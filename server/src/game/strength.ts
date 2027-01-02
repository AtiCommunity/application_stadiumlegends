import type { MatchDrink } from "../content/foods.ts";
import type { Position } from "../look.ts";
import { drinkBonus } from "./food.ts";
import { SKILL_OF, talentPoints, type Skills } from "./skills.ts";

/** What a player is worth in a match, in the position played. `skills` include the gear, `drink` is the one still active. */
export function strength(skills: Skills, position: Position, drink: MatchDrink | null): number {
  if (!drink) return talentPoints(skills, position) / 20;
  const skill = SKILL_OF[position][drink.trait];
  return talentPoints({ ...skills, [skill]: skills[skill] * (1 + drinkBonus(drink)) }, position) / 20;
}
