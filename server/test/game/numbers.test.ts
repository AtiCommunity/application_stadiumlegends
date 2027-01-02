import { expect, test } from "vitest";
import { numberSide } from "../../src/game/numbers.ts";

const nobody: (number | null)[] = Array(11).fill(null);

test("players of the game wear the number of their place", () => {
  expect(numberSide(nobody, [])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test("real players keep their number, and nobody of the game wears that of a member, even absent", () => {
  const side = numberSide(nobody.with(9, 2).with(3, 14), [2, 14, 7, 12]);
  expect(side).toEqual([1, 13, 3, 14, 5, 6, 15, 8, 9, 2, 11]);
  expect(new Set(side).size).toBe(11);
});
