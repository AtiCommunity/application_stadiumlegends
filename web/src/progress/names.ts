import { modelOf } from "../../../server/src/game/gear.ts";
import type { MessageKey } from "../i18n/index.ts";
import type { useLocale } from "../i18n/useLocale.tsx";

type Translate = ReturnType<typeof useLocale>["t"];

/** An item that came back better keeps its name, with how many times. */
export function itemName(t: Translate, item: string): string {
  const { model, version } = modelOf(item);
  const name = t(`item.${model}` as MessageKey);
  return version === 0 ? name : `${name} +${version}`;
}
