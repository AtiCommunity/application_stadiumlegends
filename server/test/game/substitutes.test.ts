import { expect, test } from "vitest";
import { ELEVEN, elevenNames } from "../../src/content/names.ts";
import { BEGINNER, substituteLevel } from "../../src/game/substitutes.ts";

test("substitutes start as beginners, then follow the best member, always behind", () => {
  expect([null, 0, BEGINNER, 2 * BEGINNER].map(substituteLevel)).toEqual(Array(4).fill(BEGINNER));
  expect(substituteLevel(300)).toBe(150);
  for (let best = BEGINNER + 1; best < 2000; best += 7) {
    expect(substituteLevel(best)).toBeLessThan(best);
    expect(substituteLevel(best + 7)).toBeGreaterThanOrEqual(substituteLevel(best));
  }
});

test("a club always has the same eleven substitutes, all different, and not those of another", () => {
  expect(elevenNames(7)).toEqual(elevenNames(7));
  expect(elevenNames(7)).not.toEqual(elevenNames(8));
  for (let club = 1; club < 200; club++) expect(new Set(elevenNames(club)).size).toBe(ELEVEN);
});
