import { expect, test } from "vitest";
import { energyLeft } from "../../src/game/energy.ts";
import { popularityLevel } from "../../src/game/popularity.ts";
import { SKILLS, talent, talentPoints, type Skills } from "../../src/game/skills.ts";
import { POSITIONS } from "../../src/look.ts";

const all = (value: number) => Object.fromEntries(SKILLS.map((skill) => [skill, value])) as Skills;

test.each(POSITIONS)("five equal skills give their plain sum: %s", (position) => {
  expect(talent(talentPoints(all(10), position))).toBe(50);
  expect(talent(talentPoints(all(37), position))).toBe(185);
});

test.each(POSITIONS)("one more point in any skill raises the talent points: %s", (position) => {
  const before = talentPoints(all(10), position);
  for (const skill of SKILLS) expect(talentPoints({ ...all(10), [skill]: 11 }, position)).toBeGreaterThan(before);
});

test("each position has its own best skill", () => {
  const best = POSITIONS.map((position) => SKILLS.toSorted((a, b) =>
    talentPoints({ ...all(0), [b]: 1 }, position) - talentPoints({ ...all(0), [a]: 1 }, position))[0]);
  expect(best).toEqual(["reflexes", "tackling", "passing", "shooting"]);
});

test("the displayed talent is a whole number, never rounded up", () => {
  expect(talent(1019)).toBe(50);
});

test("energy is whole again on a new day, without carry-over", () => {
  expect(energyLeft({ energy: 35, day: "2027-01-01" }, "2027-01-01")).toBe(35);
  expect(energyLeft({ energy: 35, day: "2027-01-01" }, "2027-01-02")).toBe(100);
});

test.each([[0, 1], [49, 1], [50, 2], [149, 2], [150, 3], [2999, 9], [3000, 10], [1_000_000, 10]])(
  "%i popularity points are level %i", (points, level) => {
    expect(popularityLevel(points)).toBe(level);
  });
