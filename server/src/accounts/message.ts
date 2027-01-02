import { SETTINGS } from "../game/settings.ts";
import { isRude } from "./nickname.ts";

// What makes a text run backwards.
const DISRUPTIVE = /[\u202A-\u202E\u2066-\u2069]/g;

/** The message as shown, on one line. Otherwise, why it is refused. */
export function checkMessage(raw: string): { text: string } | "empty" | "length" | "refused" {
  const text = raw.normalize("NFC").replace(DISRUPTIVE, "").replace(/[\s\p{Cc}]+/gu, " ").replace(/(\p{M}{3})\p{M}+/gu, "$1").trim();
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(text)) return "empty";
  if ([...text].length > SETTINGS.club.chat.length) return "length";
  return isRude(text) ? "refused" : { text };
}
