/** What the snack bar sells. Names and jokes are in the language files of the site. */
import type { Trait } from "../game/skills.ts";

/** Popularity level needed to buy it. */
type Level = 1 | 4;

/** Gives points to a skill of the position of whoever eats it, for good. */
export interface Dish {
  kind: "dish";
  trait: Trait;
  /** 1 or 4 at first, then ten more each time it comes back. */
  level: number;
}

/** Raises a skill of the position played, in the matches of the day. */
export interface MatchDrink {
  kind: "match";
  trait: Trait;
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
  "cold-chips": { kind: "dish", trait: "finishing", level: 1 },
  "volcano-curry": { kind: "dish", trait: "finishing", level: 4 },
  "shared-crisps": { kind: "dish", trait: "vision", level: 1 },
  "alphabet-soup": { kind: "dish", trait: "vision", level: 4 },
  "stale-bread": { kind: "dish", trait: "duel", level: 1 },
  "concrete-lasagne": { kind: "dish", trait: "duel", level: 4 },
  "popping-candy": { kind: "dish", trait: "speed", level: 1 },
  "jumping-beans": { kind: "dish", trait: "speed", level: 4 },
  "bottomless-pasta": { kind: "dish", trait: "stamina", level: 1 },
  "grandmother-stew": { kind: "dish", trait: "stamina", level: 4 },
  "shaken-soda": { kind: "match", trait: "finishing", level: 1 },
  "gossip-tea": { kind: "match", trait: "vision", level: 1 },
  "cactus-juice": { kind: "match", trait: "duel", level: 1 },
  "triple-coffee": { kind: "match", trait: "speed", level: 1 },
  "hose-water": { kind: "match", trait: "stamina", level: 1 },
  "boss-lemonade": { kind: "pay", level: 1 },
  "golden-smoothie": { kind: "pay", level: 4 },
  "turbo-syrup": { kind: "speed", level: 1 },
  "tornado-shake": { kind: "speed", level: 4 },
};
