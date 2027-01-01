import { expect, test } from "vitest";
import { dailyGift, nextStreak, STREAK } from "../../src/game/daily.ts";

test.each([
  ["a first visit", "", 0, "2027-01-31", 1],
  ["the day after", "2027-01-31", 1, "2027-02-01", 2],
  ["a day already counted", "2027-01-31", 3, "2027-01-31", null],
  ["a missed day", "2027-01-31", 5, "2027-02-02", 1],
  ["a whole week", "2027-01-31", 7, "2027-02-01", 1],
])("%s", (_name, last, streak, today, expected) => {
  expect(nextStreak(last, streak, today)).toBe(expected);
});

test("a week of gifts", () => {
  expect(Array.from({ length: STREAK }, (_, index) => dailyGift(index + 1))).toEqual([
    { kind: "coins", amount: 25 }, { kind: "coins", amount: 50 }, { kind: "coins", amount: 75 }, { kind: "coins", amount: 100 },
    { kind: "food" }, { kind: "stars", amount: 1 }, { kind: "stars", amount: 2 },
  ]);
});
