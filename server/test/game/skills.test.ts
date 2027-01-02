import { expect, test } from "vitest";
import { popularityLevel } from "../../src/game/popularity.ts";
import { evenSkills, SKILL_OF, SKILLS, SKILLS_OF, WEIGHTS, talent, talentPoints, type Skills } from "../../src/game/skills.ts";
import { POSITIONS } from "../../src/look.ts";

const all = (value: number) => Object.fromEntries(SKILLS.map((skill) => [skill, value])) as Skills;

test.each(POSITIONS)("five equal skills give their plain sum: %s", (position) => {
  expect(talent(talentPoints(all(10), position))).toBe(50);
  expect(talent(talentPoints(all(37), position))).toBe(185);
});

test.each(POSITIONS)("one more point in any skill raises the talent points: %s", (position) => {
  const before = talentPoints(all(10), position);
  for (const skill of SKILLS_OF[position]) expect(talentPoints({ ...all(10), [skill]: 11 }, position)).toBeGreaterThan(before);
});

test.each(POSITIONS)("each position uses five skills, and the others count for nothing: %s", (position) => {
  const own = SKILLS_OF[position].toSorted();
  expect(own).toHaveLength(5);
  expect(Object.keys(WEIGHTS[position]).toSorted()).toEqual(own);
  expect(Object.values(SKILL_OF[position]).toSorted()).toEqual(own);
  const before = talentPoints(all(10), position);
  for (const skill of SKILLS.filter((other) => !own.includes(other))) expect(talentPoints({ ...all(10), [skill]: 99 }, position)).toBe(before);
});

test("each position has its own best skill", () => {
  const best = POSITIONS.map((position) => SKILLS_OF[position].toSorted((a, b) =>
    talentPoints({ ...all(0), [b]: 1 }, position) - talentPoints({ ...all(0), [a]: 1 }, position))[0]);
  expect(best).toEqual(["reflexes", "tackling", "passing", "shooting"]);
});

test("the displayed talent is a whole number, never rounded up", () => {
  expect(talent(1019)).toBe(50);
});

test.each([[0, 1], [19, 1], [20, 2], [59, 2], [60, 3], [1099, 9], [1100, 10], [12_400, 30]])(
  "%i popularity points are level %i", (points, level) => {
    expect(popularityLevel(points)).toBe(level);
  });

test.each(POSITIONS)("the skills of a player of the game show their talent, as equal as possible: %s", (position) => {
  for (let shown = 0; shown < 500; shown++) {
    const skills = evenSkills(shown, position);
    expect(talent(talentPoints(skills, position)), `${shown}`).toBe(shown);
    const five = SKILLS_OF[position].map((skill) => skills[skill]);
    expect(Math.max(...five) - Math.min(...five)).toBeLessThanOrEqual(1);
  }
});
