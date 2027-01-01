import { expect, test } from "vitest";
import { CLUBS } from "../src/content/clubs.ts";
import { FIRST_NAMES, LAST_NAMES, fictionalName } from "../src/content/names.ts";
import { createRandom } from "../src/game/random.ts";

test("sixteen clubs, each with its own symbol and two different colours", () => {
  const clubs = Object.entries(CLUBS);
  expect(clubs).toHaveLength(16);
  for (const [id, { colours }] of clubs) {
    expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    for (const colour of colours) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    expect(colours[0]).not.toBe(colours[1]);
  }
  for (const shape of [0, 1, 2, 3]) expect(clubs.filter(([, club]) => club.shape === shape)).toHaveLength(4);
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
