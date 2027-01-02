import { expect, test } from "vitest";
import { CHANCES, dayStars, nextStreak, prizeCoins, spinWheel, STREAK, WHEEL } from "../../src/game/daily.ts";
import { createRandom } from "../../src/game/random.ts";

test.each([
  ["a first spin", "", 0, "2027-01-31", 1],
  ["the day after", "2027-01-31", 1, "2027-02-01", 2],
  ["a day already counted", "2027-01-31", 3, "2027-01-31", null],
  ["a missed day", "2027-01-31", 5, "2027-02-02", 1],
  ["a whole week", "2027-01-31", 7, "2027-02-01", 1],
])("%s", (_name, last, streak, today, expected) => {
  expect(nextStreak(last, streak, today)).toBe(expected);
});

test("the last two days of the week add stars to the spin", () => {
  expect(Array.from({ length: STREAK }, (_, index) => dayStars(index + 1))).toEqual([0, 0, 0, 0, 0, 1, 2]);
});

test("the chances written on the page are those of the wheel, out of 100", () => {
  expect(CHANCES.reduce((sum, { chance }) => sum + chance, 0)).toBe(100);
  const spins = 20_000;
  const random = createRandom("wheel");
  const seen: Partial<Record<string, number>> = {};
  for (let spin = 0; spin < spins; spin++) {
    const { prize } = WHEEL[spinWheel(random)]!;
    seen[prize] = (seen[prize] ?? 0) + 1;
  }
  for (const { prize, chance } of CHANCES) expect(Math.abs(100 * seen[prize]! / spins - chance), prize).toBeLessThan(1);
});

test("the wheel stops inside itself, whatever the draw", () => {
  expect(spinWheel(() => 0)).toBe(0);
  expect(spinWheel(() => 1 - 2 ** -32)).toBe(WHEEL.length - 1);
});

test("coins follow the pay of jobs", () => {
  expect([prizeCoins("coins", 1), prizeCoins("purse", 1)]).toEqual([110, 270]);
  expect([prizeCoins("coins", 10), prizeCoins("purse", 10)]).toEqual([300, 750]);
});
