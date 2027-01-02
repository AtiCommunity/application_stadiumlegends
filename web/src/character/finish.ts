import { foodOf } from "../../../server/src/game/food.ts";
import { itemOf, modelOf } from "../../../server/src/game/gear.ts";

/** From the weakest to the strongest. */
export const FINISHES = ["grimy", "plain", "bronze", "silver", "gold", "diamond", "space", "legendary"] as const;
export type Finish = (typeof FINISHES)[number];
/** Those that an item only gets by coming back better. */
export type Metal = Exclude<Finish, "grimy" | "plain" | "legendary">;

/** A drink never comes back better: the strong one shines. */
export type FoodFinish = Finish | "shiny";

/** Up to this popularity level, an item is in no state to be sold. */
const GRIMY_UP_TO = 3;
/** How many times an item came back to get each of these, strongest first. The last one is for good. */
const METALS: readonly (readonly [version: number, metal: Metal])[] = [[7, "space"], [4, "diamond"], [3, "gold"], [2, "silver"], [1, "bronze"]];

/** What an item is made of, or null when it is not improved. A legendary one stays itself as it grows. */
export const metalOf = (id: string): Metal | null => itemOf(id)?.rarity === "legendary" ? null : METALS.find(([version]) => modelOf(id).version >= version)?.[1] ?? null;

/** How strong an item looks: the more points it gives, the better. */
export function finishOf(id: string): Finish {
  const item = itemOf(id);
  if (item?.rarity === "legendary") return "legendary";
  return metalOf(id) ?? (item && item.level <= GRIMY_UP_TO ? "grimy" : "plain");
}

/** How strong a dish or a drink looks. The drinks of the matches come in a single strength, and stay as they are. */
export function foodFinishOf(id: string): FoodFinish {
  const food = foodOf(id);
  if (food === null || food.kind === "match") return "plain";
  return metalOf(id) ?? (food.level <= GRIMY_UP_TO ? "grimy" : food.kind === "dish" ? "plain" : "shiny");
}
