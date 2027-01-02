import { foodOf } from "../../../server/src/game/food.ts";
import { itemBonus, itemOf, modelOf, type Item } from "../../../server/src/game/gear.ts";
import { SKILLS_OF } from "../../../server/src/game/skills.ts";
import type { Position } from "../../../server/src/look.ts";
import { metalOf } from "../character/finish.ts";
import type { MessageKey } from "../i18n/index.ts";
import type { useLocale } from "../i18n/useLocale.tsx";

type Translate = ReturnType<typeof useLocale>["t"];

/** What came back better keeps its name, with what it is made of and how many times. */
function nameOf(t: Translate, kind: "item" | "food", id: string): string {
  const { model, version } = modelOf(id);
  const name = t(`${kind}.${model}` as MessageKey);
  const metal = metalOf(id);
  return metal ? `${t(`finish.${metal}`, { name })} +${version}` : name;
}

export const itemName = (t: Translate, id: string): string => nameOf(t, "item", id);
export const foodName = (t: Translate, id: string): string => nameOf(t, "food", id);

/** What an item adds to the skills, one text for each, or a single one when it improves them all. */
export function bonusText(t: Translate, item: Item, position: Position): string[] {
  const bonus = itemBonus(item, position);
  const skills = SKILLS_OF[position].filter((skill) => bonus[skill]);
  if (item.rarity === "legendary") return [t("fact.everything", { points: bonus[skills[0]!]! })];
  return skills.map((skill) => `+${bonus[skill]} ${t(`skill.${skill}`)}`);
}

/** The joke of an item: its own at first, then the one of what it is made of. */
export function itemLine(t: Translate, id: string): string {
  const metal = metalOf(id);
  return t(metal ? `finish.${metal}.${itemOf(id)!.slot}` : `item.${modelOf(id).model}.line` as MessageKey);
}

/** The joke of a food, in the same way. Only dishes come back better. */
export function foodLine(t: Translate, id: string): string {
  const food = foodOf(id);
  const metal = metalOf(id);
  return t(metal && food?.kind === "dish" ? `finish.${metal}.dish.${food.trait}` : `food.${modelOf(id).model}.line` as MessageKey);
}
