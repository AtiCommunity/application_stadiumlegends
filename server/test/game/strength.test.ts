import { expect, test } from "vitest";
import { matchReward } from "../../src/game/reward.ts";
import { strength } from "../../src/game/strength.ts";
import { STARTING_SKILLS } from "../../src/game/skills.ts";

test("without food, the strength is the talent in the position played", () => {
  expect(strength(STARTING_SKILLS, "forward", null)).toBe(50);
  expect(strength({ ...STARTING_SKILLS, shooting: 30 }, "forward", null)).toBe(100);
  expect(strength({ ...STARTING_SKILLS, shooting: 30 }, "goalkeeper", null)).toBe(55);
});

test("food raises the strength through its own skill only", () => {
  const skills = { ...STARTING_SKILLS, shooting: 40 };
  expect(strength(skills, "forward", { skill: "shooting", level: 1 })).toBeCloseTo(125 + 4 * 50 / 20);
  expect(strength(skills, "forward", { skill: "tackling", level: 1 })).toBeCloseTo(125 + 1 * 5 / 20);
});

test("a better result or a better grade never pays less, and a defeat still pays", () => {
  for (let grade = 1; grade <= 10; grade += 0.5) {
    const [loss, draw, win] = (["loss", "draw", "win"] as const).map((result) => matchReward(grade, result));
    expect(loss!.coins).toBeGreaterThan(0);
    expect(loss!.popularity).toBeGreaterThan(0);
    for (const key of ["coins", "popularity"] as const) {
      expect(win![key]).toBeGreaterThanOrEqual(draw![key]);
      expect(draw![key]).toBeGreaterThanOrEqual(loss![key]);
      if (grade > 1) expect(loss![key]).toBeGreaterThanOrEqual(matchReward(grade - 0.5, "loss")[key]);
    }
  }
  expect(matchReward(6, "win")).toEqual({ coins: 30, popularity: 9 });
});
