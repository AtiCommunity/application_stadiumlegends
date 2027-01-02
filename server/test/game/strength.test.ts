import { expect, test } from "vitest";
import { strength } from "../../src/game/strength.ts";
import { STARTING_SKILLS } from "../../src/game/skills.ts";

test("without a drink, the strength is the talent in the position played", () => {
  expect(strength(STARTING_SKILLS, "forward", null)).toBe(50);
  expect(strength({ ...STARTING_SKILLS, shooting: 30 }, "forward", null)).toBe(100);
  expect(strength({ ...STARTING_SKILLS, shooting: 30 }, "goalkeeper", null)).toBe(50);
  expect(strength({ ...STARTING_SKILLS, stamina: 30 }, "goalkeeper", null)).toBe(70);
});

test("a drink raises the strength through its own skill only", () => {
  const skills = { ...STARTING_SKILLS, shooting: 40 };
  expect(strength(skills, "forward", { kind: "match", trait: "finishing", level: 1 })).toBeCloseTo(125 + 4 * 50 / 20);
  expect(strength(skills, "forward", { kind: "match", trait: "duel", level: 1 })).toBeCloseTo(125 + 1 * 5 / 20);
});
