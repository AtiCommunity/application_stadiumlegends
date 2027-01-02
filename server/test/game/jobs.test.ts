import { expect, test } from "vitest";
import { JOBS } from "../../src/content/jobs.ts";
import { drawJobs, payAt } from "../../src/game/jobs.ts";
import { createRandom } from "../../src/game/random.ts";

const draw = (seed: string, level = 1, managerBonus = 0) => drawJobs(createRandom(seed), { level, managerBonus });
const seeds = Array.from({ length: 200 }, (_, index) => `seed ${index}`);

test("there are 20 different jobs, and all of them come up", () => {
  expect(new Set(JOBS).size).toBe(20);
  expect(new Set(seeds.flatMap((seed) => draw(seed).map(({ job }) => job)))).toEqual(new Set(JOBS));
});

test("one job is offered at a time", () => {
  for (const seed of seeds) expect(draw(seed)).toHaveLength(1);
});

test("the same seed draws the same offers, another seed draws others", () => {
  expect(draw("a")).toEqual(draw("a"));
  expect(draw("a")).not.toEqual(draw("b"));
});

test("the pay stays within 15% of 54 coins an hour", () => {
  for (const { coinsPerHour } of seeds.flatMap((seed) => draw(seed))) {
    expect(Number.isInteger(coinsPerHour)).toBe(true);
    expect(Math.abs(coinsPerHour - 54)).toBeLessThanOrEqual(54 * 0.15 + 0.5);
  }
});

test("every popularity level pays more, nearly three times as much at the tenth, and so does a manager", () => {
  for (const seed of seeds) {
    const pay = (level: number, bonus = 0) => draw(seed, level, bonus)[0]!.coinsPerHour;
    for (let level = 2; level <= 10; level++) expect(pay(level)).toBeGreaterThan(pay(level - 1));
    expect(pay(10) / pay(1)).toBeCloseTo(2.77, 0);
    expect(pay(1, 0.4)).toBeGreaterThan(pay(1));
  }
});

test("the pay keeps growing with every popularity level, steadily from the tenth on", () => {
  for (let level = 1; level < 100; level++) expect(payAt(level + 1)).toBeGreaterThan(payAt(level));
  expect(payAt(10)).toBeCloseTo(1.12 ** 9);
  expect(payAt(40) - payAt(30)).toBeCloseTo(payAt(20) - payAt(10));
  expect(payAt(30)).toBeCloseTo(8.7, 1);
});
