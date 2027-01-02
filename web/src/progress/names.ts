import { modelOf } from "../../../server/src/game/gear.ts";
import type { MessageKey } from "../i18n/index.ts";
import type { useLocale } from "../i18n/useLocale.tsx";

type Translate = ReturnType<typeof useLocale>["t"];

/** What came back better keeps its name, with how many times. */
function nameOf(t: Translate, kind: "item" | "food", id: string): string {
  const { model, version } = modelOf(id);
  const name = t(`${kind}.${model}` as MessageKey);
  return version === 0 ? name : `${name} +${version}`;
}

export const itemName = (t: Translate, id: string): string => nameOf(t, "item", id);
export const foodName = (t: Translate, id: string): string => nameOf(t, "food", id);
