import { expect, test } from "vitest";
import { en } from "../src/i18n/en.ts";
import { fr } from "../src/i18n/fr.ts";
import { pickLocale, translate } from "../src/i18n/index.ts";

test.each([
  [null, ["fr-CA", "en"], "fr"],
  [null, ["de", "fr"], "fr"],
  [null, ["de"], "en"],
  [null, [], "en"],
  ["fr", ["en"], "fr"],
  ["klingon", ["fr"], "fr"],
])("pickLocale(%s, %s) is %s", (saved, browser, expected) => {
  expect(pickLocale(saved, browser)).toBe(expected);
});

const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map((match) => match[0]).sort();

test("both languages have the same keys and placeholders", () => {
  expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    expect(placeholders(fr[key]), key).toEqual(placeholders(en[key]));
  }
});

test("no text is empty", () => {
  for (const text of [...Object.values(en), ...Object.values(fr)]) expect(text.trim()).not.toBe("");
});

test("translate fills the placeholders and leaves unknown ones visible", () => {
  expect(translate("en", "app.title", { page: "Club", name: "$& Rovers" })).toBe("Club · Stadium Legends");
  expect(translate("fr", "app.title")).toBe("{page} · Stadium Legends");
});
