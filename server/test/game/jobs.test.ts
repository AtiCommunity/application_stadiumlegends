import { expect, test } from "vitest";
import { JOBS } from "../../src/content/jobs.ts";
import { drawJobs } from "../../src/game/jobs.ts";
import { createRandom } from "../../src/game/random.ts";
import { trainingPrice } from "../../src/game/training.ts";

const draw = (seed: string, level = 1, managerBonus = 0) => drawJobs(createRandom(seed), { level, managerBonus });
const seeds = Array.from({ length: 200 }, (_, index) => `seed ${index}`);

test("there are 20 different jobs, and all of them come up", () => {
  expect(new Set(JOBS).size).toBe(20);
  expect(new Set(seeds.flatMap((seed) => draw(seed).map(({ job }) => job)))).toEqual(new Set(JOBS));
});

test("the three offers are three different jobs of 2, 5 and 10 minutes", () => {
  for (const seed of seeds) {
    const offers = draw(seed);
    expect(offers.map(({ minutes, energy }) => [minutes, energy])).toEqual([[2, 5], [5, 10], [10, 20]]);
    expect(new Set(offers.map(({ job }) => job)).size).toBe(3);
  }
});

test("the same seed draws the same offers, another seed draws others", () => {
  expect(draw("a")).toEqual(draw("a"));
  expect(draw("a")).not.toEqual(draw("b"));
});

test("the pay stays within 15% of 4 coins per energy point", () => {
  for (const { energy, coins } of seeds.flatMap((seed) => draw(seed))) {
    expect(Number.isInteger(coins)).toBe(true);
    expect(Math.abs(coins - energy * 4)).toBeLessThanOrEqual(energy * 4 * 0.15 + 0.5);
  }
});

test("a better popularity level or manager never pays less", () => {
  for (const seed of seeds) {
    for (const index of [0, 1, 2]) {
      const pay = (level: number, bonus = 0) => draw(seed, level, bonus)[index]!.coins;
      for (let level = 2; level <= 10; level++) expect(pay(level)).toBeGreaterThanOrEqual(pay(level - 1));
      expect(pay(1, 0.4)).toBeGreaterThan(pay(1));
    }
  }
});

test("the price of a training grows with the skill and drops by 30% when catching up", () => {
  expect(trainingPrice(10, false)).toBe(30);
  expect(trainingPrice(11, false)).toBe(32);
  expect(trainingPrice(10, true)).toBe(21);
});
