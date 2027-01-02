import { expect, test } from "vitest";
import { COUNTRIES } from "../../server/src/content/countries.ts";
import { countriesIn, countryName, flagOf, guessCountry } from "../src/character/countries.ts";

test.each(["en", "fr"] as const)("every country has a flag and a name of its own in %s", (locale) => {
  for (const country of COUNTRIES) {
    expect(flagOf(country), country).toBeTruthy();
    expect(countryName(country, locale), country).not.toBe(country);
  }
  expect(new Set(countriesIn(locale).map(({ name }) => name)).size).toBe(COUNTRIES.length);
});

test("countries follow the alphabet of the reader", () => {
  const names = countriesIn("fr").map(({ name }) => name);
  expect(names.indexOf("Égypte")).toBeLessThan(names.indexOf("France"));
});

test.each([
  [["fr"], "FR"], [["fr-CA", "en"], "CA"], [["pt"], "BR"], [["es-419", "de"], "DE"], [["not a language", "it"], "IT"], [[], "FR"],
])("languages %s are a guess of %s", (languages, country) => {
  expect(guessCountry(languages)).toBe(country);
});
