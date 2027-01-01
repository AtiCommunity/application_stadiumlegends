import { expect, test } from "vitest";
import { createRandom } from "../../src/game/random.ts";
import { SKILLS, WEIGHTS } from "../../src/game/skills.ts";
import { POSITIONS } from "../../src/look.ts";
import { comboAfter, comboHundredths, drawTrainings, nextInCombo } from "../../src/game/training.ts";

const draws = Array.from({ length: 1000 }, (_, index) => drawTrainings(createRandom(`training:1:${index}`)));

test("three different skills are offered, in their usual order", () => {
  for (const skills of draws) expect(skills).toEqual(SKILLS.filter((skill) => skills.includes(skill)));
  expect(new Set(draws.map((skills) => skills.length))).toEqual(new Set([3]));
});

test("every skill comes up as often as the others", () => {
  for (const skill of SKILLS) {
    const share = draws.filter((skills) => skills.includes(skill)).length / draws.length;
    expect(share, skill).toBeGreaterThan(0.54);
    expect(share, skill).toBeLessThan(0.66);
  }
});

test("the skill that continues a combo is always offered, without changing the others more than needed", () => {
  for (const skill of SKILLS) for (const [index, without] of draws.entries()) {
    const skills = drawTrainings(createRandom(`training:1:${index}`), skill);
    expect(skills).toEqual(SKILLS.filter((other) => skills.includes(other)));
    expect(skills).toContain(skill);
    expect(skills).toHaveLength(3);
    if (without.includes(skill)) expect(skills).toEqual(without);
    else expect(skills.filter((other) => without.includes(other))).toHaveLength(2);
  }
});

test.each(POSITIONS)("the combo of a %s is a loop of its four most useful skills", (position) => {
  const useless = SKILLS.toSorted((a, b) => WEIGHTS[position][a] - WEIGHTS[position][b])[0]!;
  expect(nextInCombo(position, useless)).toBeNull();
  expect(nextInCombo(position, null)).toBeNull();
  const seen = [SKILLS.find((skill) => skill !== useless)!];
  for (let link = 1; link < 4; link++) seen.push(nextInCombo(position, seen.at(-1)!)!);
  expect(new Set(seen).size).toBe(4);
  expect(nextInCombo(position, seen.at(-1)!)).toBe(seen[0]);
});

test("positions have different combos", () => {
  expect(new Set(POSITIONS.map((position) => SKILLS.map((skill) => nextInCombo(position, skill)).join())).size).toBe(POSITIONS.length);
});

test("the choice of the training makes, grows or breaks the combo", () => {
  const next = nextInCombo("forward", "shooting")!;
  const wrong = SKILLS.find((skill) => skill !== next && nextInCombo("forward", skill) !== null)!;
  const useless = SKILLS.find((skill) => nextInCombo("forward", skill) === null)!;
  expect(comboAfter("forward", { last: null, count: 0 }, "shooting")).toBe(1);
  expect(comboAfter("forward", { last: "shooting", count: 1 }, next)).toBe(2);
  expect(comboAfter("forward", { last: "shooting", count: 5 }, next)).toBe(6);
  expect(comboAfter("forward", { last: "shooting", count: 5 }, wrong)).toBe(1);
  expect(comboAfter("forward", { last: "shooting", count: 5 }, "shooting")).toBe(1);
  expect(comboAfter("forward", { last: "shooting", count: 5 }, useless)).toBe(0);
});

test("each link of a combo adds 10%, up to 50%", () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7, 100].map(comboHundredths)).toEqual([0, 0, 10, 20, 30, 40, 50, 50, 50]);
});
