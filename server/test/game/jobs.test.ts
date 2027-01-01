import { expect, test } from "vitest";
import { JOBS } from "../../src/content/jobs.ts";
import { drawJobs } from "../../src/game/jobs.ts";
import { createRandom } from "../../src/game/random.ts";

const draw = (seed: string, level = 1, managerBonus = 0) => drawJobs(createRandom(seed), { level, managerBonus });
const seeds = Array.from({ length: 200 }, (_, index) => `seed ${index}`);

test("there are 20 different jobs, and all of them come up", () => {
  expect(new Set(JOBS).size).toBe(20);
  expect(new Set(seeds.flatMap((seed) => draw(seed).map(({ job }) => job)))).toEqual(new Set(JOBS));
});

test("the three offers are three different jobs", () => {
  for (const seed of seeds) expect(new Set(draw(seed).map(({ job }) => job)).size).toBe(3);
});

test("the same seed draws the same offers, another seed draws others", () => {
  expect(draw("a")).toEqual(draw("a"));
  expect(draw("a")).not.toEqual(draw("b"));
});

test("the pay stays within 15% of 25 coins an hour", () => {
  for (const { coinsPerHour } of seeds.flatMap((seed) => draw(seed))) {
    expect(Number.isInteger(coinsPerHour)).toBe(true);
    expect(Math.abs(coinsPerHour - 25)).toBeLessThanOrEqual(25 * 0.15 + 0.5);
  }
});

test("a better popularity level or manager never pays less", () => {
  for (const seed of seeds) {
    for (const index of [0, 1, 2]) {
      const pay = (level: number, bonus = 0) => draw(seed, level, bonus)[index]!.coinsPerHour;
      for (let level = 2; level <= 10; level++) expect(pay(level)).toBeGreaterThanOrEqual(pay(level - 1));
      expect(pay(1, 0.4)).toBeGreaterThan(pay(1));
    }
  }
});
