/** What can be eaten before a match. Names and jokes are in the language files of the site. */
import type { Skill } from "../game/skills.ts";

export interface Food {
  skill: Skill;
  /** Popularity level needed to buy it. */
  level: 1 | 4;
}

export const FOODS: Readonly<Record<string, Food>> = {
  "cold-chips": { skill: "shooting", level: 1 },
  "volcano-curry": { skill: "shooting", level: 4 },
  "shared-crisps": { skill: "passing", level: 1 },
  "alphabet-soup": { skill: "passing", level: 4 },
  "stale-bread": { skill: "tackling", level: 1 },
  "concrete-lasagne": { skill: "tackling", level: 4 },
  "triple-coffee": { skill: "reflexes", level: 1 },
  "jumping-beans": { skill: "reflexes", level: 4 },
  "bottomless-pasta": { skill: "stamina", level: 1 },
  "grandmother-stew": { skill: "stamina", level: 4 },
};
