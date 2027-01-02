/** The names and the flags of the countries. */
import { COUNTRIES } from "../../../server/src/content/countries.ts";
import type { Locale } from "../../../server/src/api.ts";

const FILES = import.meta.glob<string>("../../../node_modules/country-flag-icons/3x2/??.svg", { query: "?url", import: "default", eager: true });

/** The address of a flag. Undefined for a code that means nothing. */
export const flagOf = (country: string): string | undefined => FILES[`../../../node_modules/country-flag-icons/3x2/${country}.svg`];

/** Like numbers and dates, countries are named by the browser. */
export const countryName = (country: string, locale: Locale): string => new Intl.DisplayNames(locale, { type: "region" }).of(country) ?? country;

/** Every country with its name, in alphabetical order. */
export const countriesIn = (locale: Locale): { code: string; name: string }[] =>
  COUNTRIES.map((code) => ({ code, name: countryName(code, locale) })).toSorted((a, b) => a.name.localeCompare(b.name, locale));

/** Where someone who reads these languages most likely comes from: a first guess, to change if it is wrong. */
export function guessCountry(languages: readonly string[]): string {
  for (const language of languages) {
    try {
      const { region } = new Intl.Locale(language).maximize();
      if (region && COUNTRIES.includes(region)) return region;
    } catch {
      // Not a language: the next one may be.
    }
  }
  return "FR";
}
