import { expect, test } from "vitest";
import { lastKickOff, nextKickOff } from "../../src/game/kickoffs.ts";

const next = (now: string) => nextKickOff(new Date(now)).toISOString();
const last = (now: string) => lastKickOff(new Date(now)).toISOString();

test("kick-offs are at 10:00, 14:00, 18:00 and 22:00 in Paris, in winter and in summer", () => {
  expect(next("2027-01-15T00:00:00Z")).toBe("2027-01-15T09:00:00.000Z");
  expect(next("2027-01-15T09:00:01Z")).toBe("2027-01-15T13:00:00.000Z");
  expect(next("2027-01-15T22:00:00Z")).toBe("2027-01-16T09:00:00.000Z");
  expect(next("2027-07-15T09:00:00Z")).toBe("2027-07-15T12:00:00.000Z");
});

test("a kick-off is the last one from its very first moment", () => {
  expect(last("2027-01-15T12:59:59.999Z")).toBe("2027-01-15T09:00:00.000Z");
  expect(last("2027-01-15T13:00:00Z")).toBe("2027-01-15T13:00:00.000Z");
  expect(next("2027-01-15T13:00:00Z")).toBe("2027-01-15T17:00:00.000Z");
  expect(last("2027-01-15T02:00:00Z")).toBe("2027-01-14T21:00:00.000Z");
  // After midnight in Paris and before the game day changes.
  expect(last("2027-01-15T23:30:00Z")).toBe("2027-01-15T21:00:00.000Z");
});

test.each([
  ["2027-03-27T21:00:00Z", ["2027-03-28T08:00:00.000Z", "2027-03-28T12:00:00.000Z", "2027-03-28T16:00:00.000Z", "2027-03-28T20:00:00.000Z"]],
  ["2027-10-30T20:00:00Z", ["2027-10-31T09:00:00.000Z", "2027-10-31T13:00:00.000Z", "2027-10-31T17:00:00.000Z", "2027-10-31T21:00:00.000Z"]],
])("four kick-offs also on the day the clocks change, after %s", (from, expected) => {
  let now = new Date(from);
  expect(expected.map(() => (now = nextKickOff(now)).toISOString())).toEqual(expected);
});
