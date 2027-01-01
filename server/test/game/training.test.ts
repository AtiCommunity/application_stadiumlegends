import { expect, test } from "vitest";
import { createRandom } from "../../src/game/random.ts";
import { SKILLS } from "../../src/game/skills.ts";
import { comboHundredths, drawTrainings } from "../../src/game/training.ts";

const draws = Array.from({ length: 1000 }, (_, index) => drawTrainings(createRandom(`training:1:${index}`)));

test("three different skills are offered, in their usual order", () => {
  for (const skills of draws) expect(skills).toEqual(SKILLS.filter((skill) => skills.includes(skill)));
  expect(new Set(draws.map((skills) => skills.length))).toEqual(new Set([3]));
});

test("every skill comes up as often as the others", () => {
  for (const skill of SKILLS) {
    const share = draws.filter((skills) => skills.includes(skill)).length / draws.length;
    expect(share, skill).toBeGreaterThan(0.54);
    expect(share, skill).toBeLessThan(0.66);
  }
});

test("each training in a row adds 10%, up to 50%", () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7, 100].map(comboHundredths)).toEqual([0, 0, 10, 20, 30, 40, 50, 50, 50]);
});
