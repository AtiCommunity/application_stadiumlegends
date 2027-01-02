import type { ClubCard } from "../../../server/src/api.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import type { useLocale } from "../i18n/useLocale.tsx";

type Translate = ReturnType<typeof useLocale>["t"];
type Place = Pick<NonNullable<ClubCard["league"]>, "level" | "division">;

/** The name of a league. The lowest levels share one, with a number. */
export function leagueName(t: Translate, { level, division }: Place): string {
  const key = `league.${level}`;
  const name = Object.hasOwn(en, key) ? t(key as MessageKey) : t("league.lower", { level });
  return level === 1 ? name : t("league.group", { name, division });
}

export const leaguePath = ({ level, division }: Place) => `/leagues/${level}/${division}`;

/** Two groups below each one. */
export const groupsOf = (level: number) => 2 ** (level - 1);
