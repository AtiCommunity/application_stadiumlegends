import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";

/** The name of a club, even of one that left the game since. */
export const clubName = (club: string): MessageKey =>
  (Object.hasOwn(en, `club.${club}`) ? `club.${club}` : "club.unknown") as MessageKey;
