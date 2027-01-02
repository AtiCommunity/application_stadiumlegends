import { itemOf, modelOf } from "../../../server/src/game/gear.ts";
import { metalOf } from "../character/finish.ts";
import type { MessageKey } from "../i18n/index.ts";
import type { useLocale } from "../i18n/useLocale.tsx";

type Translate = ReturnType<typeof useLocale>["t"];

/** An item that came back better keeps its name, with what it is made of and how many times. */
export function itemName(t: Translate, id: string): string {
  const { model, version } = modelOf(id);
  const name = t(`item.${model}` as MessageKey);
  const metal = metalOf(id);
  return metal ? `${t(`finish.${metal}`, { name })} +${version}` : name;
}

/** Its joke: its own at first, then the one of what it is made of. */
export function itemLine(t: Translate, id: string): string {
  const metal = metalOf(id);
  return t(metal ? `finish.${metal}.${itemOf(id)!.slot}` : `item.${modelOf(id).model}.line` as MessageKey);
}

/** A dish that came back better keeps its name, with how many times. */
export function foodName(t: Translate, id: string): string {
  const { model, version } = modelOf(id);
  const name = t(`food.${model}` as MessageKey);
  return version === 0 ? name : `${name} +${version}`;
}
