import { expect, test } from "vitest";
import { CLUBS, COLOURS, isCrest, isShirt, SHIRT_COLOURS } from "../src/content/clubs.ts";
import { COUNTRIES } from "../src/content/countries.ts";
import { FIRST_NAMES, LAST_NAMES, USUAL_COUNTRIES, fictionalCountry, fictionalName } from "../src/content/names.ts";
import { createRandom } from "../src/game/random.ts";

test("forty-eight clubs, each with its own symbol, and no two with the same outline and colours", () => {
  const clubs = Object.entries(CLUBS);
  expect(clubs).toHaveLength(48);
  for (const [id, design] of clubs) {
    expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(isCrest(design)).toBe(true);
    expect(design.symbol).toBe(id);
  }
  expect(new Set(clubs.map(([, { shape, colours }]) => `${shape} ${colours}`)).size).toBe(48);
  for (const shape of [0, 1, 2, 3]) expect(clubs.filter(([, club]) => club.shape === shape)).toHaveLength(12);
  for (const [field, second] of COLOURS) {
    for (const colour of [field, second]) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    expect(field).not.toBe(second);
  }
});

test("only crests that the site can draw are accepted", () => {
  const crest = CLUBS["pigeon"]!;
  const wrong = [null, "pigeon", [], {}, { ...crest, shape: 4 }, { ...crest, shape: "1" }, { ...crest, colours: -1 }, { ...crest, colours: 1.5 },
    { ...crest, colours: COLOURS.length }, { ...crest, symbol: "constructor" }, { ...crest, symbol: 3 }, { ...crest, more: 1 }];
  for (const value of wrong) expect(isCrest(value), JSON.stringify(value)).toBe(false);
});

test("1600 possible names, none twice, all short enough for a phone", () => {
  const names = FIRST_NAMES.flatMap((first) => LAST_NAMES.map((last) => `${first} ${last}`));
  expect(new Set(names).size).toBe(1600);
  for (const name of names) expect(name.length).toBeLessThanOrEqual(20);
  const random = createRandom("names");
  const drawn = Array.from({ length: 500 }, () => fictionalName(random));
  expect(drawn.every((name) => names.includes(name))).toBe(true);
  expect(new Set(drawn).size).toBeGreaterThan(300);
});

test("a shirt has a known pattern and two known colours, and nothing more", () => {
  const shirt = { pattern: "hoops", colours: 0, trim: SHIRT_COLOURS.length - 1 };
  expect(isShirt(shirt)).toBe(true);
  const wrong = [null, "hoops", {}, { ...shirt, pattern: "invisible" }, { ...shirt, colours: -1 }, { ...shirt, colours: 0.5 }, { ...shirt, trim: SHIRT_COLOURS.length }, { ...shirt, sponsor: "x" }];
  for (const value of wrong) expect(isShirt(value), JSON.stringify(value)).toBe(false);
});

test("the colours of a crest are the first ones of a shirt", () => {
  expect(SHIRT_COLOURS.slice(0, COLOURS.length)).toEqual(COLOURS);
});

test("most fictional players come from a few countries, the others from anywhere", () => {
  expect(USUAL_COUNTRIES.filter((code) => !COUNTRIES.includes(code))).toEqual([]);
  const draws = (...values: number[]) => fictionalCountry(() => values.shift()!);
  expect([draws(0, 0), draws(0.74, 0.999), draws(0.75, 0), draws(0.999, 0.999)]).toEqual([USUAL_COUNTRIES[0], USUAL_COUNTRIES.at(-1), COUNTRIES[0], COUNTRIES.at(-1)]);
});
