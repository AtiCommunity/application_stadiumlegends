import type { ClubBadge } from "../../../server/src/api.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import type { useLocale } from "../i18n/useLocale.tsx";

type Translate = ReturnType<typeof useLocale>["t"];

const keyOf = (game: string | null) => (Object.hasOwn(en, `club.${game}`) ? `club.${game}` : "club.unknown");

/** The name of a club, even of one that left the game since. */
export function clubName(t: Translate, { name, game, side }: ClubBadge): string {
  return name ?? t(keyOf(game) as MessageKey) + (side > 1 ? ` ${side}` : "");
}

/** What is said of a club run by the game. */
export const clubLine = (t: Translate, { game }: ClubBadge): string => t(`${keyOf(game)}.line` as MessageKey);
