import { expect, test } from "vitest";
import { popularityLevel, popularityNeeded } from "../../src/game/popularity.ts";

test("a level starts at the points it needs, far beyond the tenth", () => {
  expect([0, 19, 20, 1099, 1100, 1379, 1380].map(popularityLevel)).toEqual([1, 1, 2, 9, 10, 10, 11]);
  for (const level of [2, 10, 11, 30, 100, 1000]) {
    expect([popularityLevel(popularityNeeded(level) - 1), popularityLevel(popularityNeeded(level))]).toEqual([level - 1, level]);
  }
});

test("each level takes more points than the one before", () => {
  const step = (level: number) => popularityNeeded(level + 1) - popularityNeeded(level);
  for (let level = 1; level < 200; level++) expect(step(level + 1)).toBeGreaterThanOrEqual(step(level));
  // About 45 points a day: four months, then ten, then more than two years.
  expect([20, 30, 50].map(popularityNeeded)).toEqual([5_250, 12_400, 35_700]);
});
