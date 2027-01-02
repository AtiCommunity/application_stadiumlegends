import { expect, test } from "vitest";
import { physioRefusal } from "../../src/game/physio.ts";

test.each([
  ["tired enough", { energy: 75, stars: 1, visits: 1 }, null],
  ["a point too many", { energy: 76, stars: 1, visits: 0 }, "too_fresh"],
  ["ten times already", { energy: 0, stars: 9, visits: 10 }, "physio_closed"],
  ["no star", { energy: 0, stars: 0, visits: 0 }, "no_stars"],
])("%s", (_name, state, expected) => {
  expect(physioRefusal(state)).toBe(expected);
});
