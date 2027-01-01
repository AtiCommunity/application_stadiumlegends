import { expect, test } from "vitest";
import { gameDay, nextDayAt } from "../../src/game/day.ts";

const HOUR = 3_600_000;

test.each([
  ["winter, 03:59 in Paris", "2027-01-15T02:59:59Z", "2027-01-14"],
  ["winter, 04:00 in Paris", "2027-01-15T03:00:00Z", "2027-01-15"],
  ["summer, 03:59 in Paris", "2027-07-15T01:59:59Z", "2027-07-14"],
  ["summer, 04:00 in Paris", "2027-07-15T02:00:00Z", "2027-07-15"],
  ["the first night of the year", "2027-01-01T00:30:00Z", "2026-12-31"],
])("the day changes at 04:00 in Paris: %s", (_name, now, day) => {
  expect(gameDay(new Date(now))).toBe(day);
});

test.each([
  ["an ordinary day", "2027-01-15T12:00:00Z", "2027-01-16T03:00:00.000Z"],
  ["right at 04:00", "2027-01-15T03:00:00Z", "2027-01-16T03:00:00.000Z"],
  ["the last minute", "2027-01-15T02:59:00Z", "2027-01-15T03:00:00.000Z"],
  ["clocks go forward", "2027-03-27T12:00:00Z", "2027-03-28T02:00:00.000Z"],
  ["clocks go back", "2027-10-30T12:00:00Z", "2027-10-31T03:00:00.000Z"],
])("the next day starts at 04:00 in Paris: %s", (_name, now, next) => {
  expect(nextDayAt(new Date(now)).toISOString()).toBe(next);
});

test("the nights when the clocks change have one change of day each", () => {
  for (const night of ["2027-03-27T20:00:00Z", "2027-10-30T20:00:00Z"]) {
    const days = Array.from({ length: 24 }, (_, hour) => gameDay(new Date(Date.parse(night) + hour * HOUR)));
    expect(days.filter((day, index) => index > 0 && day !== days[index - 1])).toHaveLength(1);
  }
});
