/** What the snack bar sells. Names and jokes are in the language files of the site. */
import type { Skill } from "../game/skills.ts";

/** Popularity level needed to buy it. */
type Level = 1 | 4;

/** Gives points to its skill, for good. */
export interface Dish {
  kind: "dish";
  skill: Skill;
  level: Level;
}

/** Raises its skill in the matches of the day. */
export interface MatchDrink {
  kind: "match";
  skill: Skill;
  level: Level;
}

/** For a day: jobs pay more, or jobs and trainings end sooner. */
export interface WorkDrink {
  kind: "pay" | "speed";
  level: Level;
}

export type Drink = MatchDrink | WorkDrink;
export type Food = Dish | Drink;

export const FOODS: Readonly<Record<string, Food>> = {
  "cold-chips": { kind: "dish", skill: "shooting", level: 1 },
  "volcano-curry": { kind: "dish", skill: "shooting", level: 4 },
  "shared-crisps": { kind: "dish", skill: "passing", level: 1 },
  "alphabet-soup": { kind: "dish", skill: "passing", level: 4 },
  "stale-bread": { kind: "dish", skill: "tackling", level: 1 },
  "concrete-lasagne": { kind: "dish", skill: "tackling", level: 4 },
  "popping-candy": { kind: "dish", skill: "reflexes", level: 1 },
  "jumping-beans": { kind: "dish", skill: "reflexes", level: 4 },
  "bottomless-pasta": { kind: "dish", skill: "stamina", level: 1 },
  "grandmother-stew": { kind: "dish", skill: "stamina", level: 4 },
  "shaken-soda": { kind: "match", skill: "shooting", level: 1 },
  "gossip-tea": { kind: "match", skill: "passing", level: 1 },
  "cactus-juice": { kind: "match", skill: "tackling", level: 1 },
  "triple-coffee": { kind: "match", skill: "reflexes", level: 1 },
  "hose-water": { kind: "match", skill: "stamina", level: 1 },
  "boss-lemonade": { kind: "pay", level: 1 },
  "golden-smoothie": { kind: "pay", level: 4 },
  "turbo-syrup": { kind: "speed", level: 1 },
  "tornado-shake": { kind: "speed", level: 4 },
};
