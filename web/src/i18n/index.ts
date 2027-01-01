import type { Locale } from "../../../server/src/api.ts";
import { en, type MessageKey } from "./en.ts";
import { fr } from "./fr.ts";

export type { Locale, MessageKey };
export type Params = Record<string, string | number>;

/** Each language under its own name, as shown in the language switch. */
export const LOCALES: Record<Locale, string> = { en: "English", fr: "Français" };

const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, fr };

const isLocale = (value: string): value is Locale => Object.hasOwn(LOCALES, value);

/** The saved choice, otherwise the first browser language the game speaks, otherwise English. */
export function pickLocale(saved: string | null, browser: readonly string[]): Locale {
  const languages = browser.map((tag) => tag.toLowerCase().split("-")[0]!);
  return [saved ?? "", ...languages].find(isLocale) ?? "en";
}

export function translate(locale: Locale, key: MessageKey, params: Params = {}): string {
  return MESSAGES[locale][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder);
}
