import type { MatchDrink } from "../content/foods.ts";
import type { Position } from "../look.ts";
import { drinkBonus } from "./food.ts";
import { SKILL_OF, talentPoints, type Skills } from "./skills.ts";

/** What a player brings to a match played in this position. `skills` include the gear, `drink` is the one still active. */
export function matchSkills(skills: Skills, position: Position, drink: MatchDrink | null): Skills {
  if (!drink) return skills;
  const skill = SKILL_OF[position][drink.trait];
  return { ...skills, [skill]: skills[skill] * (1 + drinkBonus(drink)) };
}

/** What they are worth there, in one number. */
export const strength = (skills: Skills, position: Position, drink: MatchDrink | null): number =>
  talentPoints(matchSkills(skills, position, drink), position) / 20;
