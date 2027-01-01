import { expect, test } from "vitest";
import { FEATURES, isLook, LOOK_OPTIONS, randomLook, repairLook, type Look } from "../src/look.ts";

const first = Object.fromEntries(FEATURES.map((feature) => [feature, 0])) as Look;
const last = Object.fromEntries(FEATURES.map((feature) => [feature, LOOK_OPTIONS[feature] - 1])) as Look;

test("the first and last choices of every feature are accepted", () => {
  expect(isLook(first)).toBe(true);
  expect(isLook(last)).toBe(true);
});

test.each([
  ["nothing", null],
  ["a text", "look"],
  ["a list", FEATURES.map(() => 0)],
  ["a missing feature", { ...first, nose: undefined }],
  ["an unknown feature", { ...first, wings: 0 }],
  ["an unknown feature instead of a real one", { ...first, nose: undefined, wings: 0 }],
  ["a decimal", { ...first, nose: 0.5 }],
  ["a number written as text", { ...first, nose: "0" }],
  ["a negative number", { ...first, nose: -1 }],
  ["a choice after the last one", { ...first, nose: LOOK_OPTIONS.nose }],
  ["not a number", { ...first, nose: NaN }],
])("%s is refused", (_name, value) => {
  expect(isLook(value)).toBe(false);
});

test("a random look reaches both ends of every feature and stays inside", () => {
  expect(randomLook(() => 0)).toEqual(first);
  expect(randomLook(() => 0.9999)).toEqual(last);
});

test("a choice that no longer exists becomes the first one, the others stay", () => {
  expect(repairLook({ ...last, nose: 99 })).toEqual({ ...last, nose: 0 });
});
