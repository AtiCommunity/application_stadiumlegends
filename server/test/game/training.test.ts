import { expect, test } from "vitest";
import { payAt } from "../../src/game/jobs.ts";
import { createRandom } from "../../src/game/random.ts";
import { SKILLS, SKILLS_OF, WEIGHTS } from "../../src/game/skills.ts";
import { POSITIONS } from "../../src/look.ts";
import { SETTINGS } from "../../src/game/settings.ts";
import { comboAfter, comboHundredths, drawSession, drawStar, drawTrainings, nextInCombo, trainingEnergy, trainingThousandths, wholePoints } from "../../src/game/training.ts";

const draws = Array.from({ length: 1000 }, (_, index) => drawTrainings(createRandom(`training:1:${index}`), "midfielder"));
const OWN = SKILLS_OF.midfielder;

test("three different skills are offered, in their usual order", () => {
  for (const skills of draws) expect(skills).toEqual(OWN.filter((skill) => skills.includes(skill)));
  expect(new Set(draws.map((skills) => skills.length))).toEqual(new Set([3]));
});

test("every skill comes up as often as the others", () => {
  for (const skill of OWN) {
    const share = draws.filter((skills) => skills.includes(skill)).length / draws.length;
    expect(share, skill).toBeGreaterThan(0.54);
    expect(share, skill).toBeLessThan(0.66);
  }
});

test("the skill that continues a combo is always offered, without changing the others more than needed", () => {
  for (const skill of OWN) for (const [index, without] of draws.entries()) {
    const skills = drawTrainings(createRandom(`training:1:${index}`), "midfielder", skill);
    expect(skills).toEqual(OWN.filter((other) => skills.includes(other)));
    expect(skills).toContain(skill);
    expect(skills).toHaveLength(3);
    if (without.includes(skill)) expect(skills).toEqual(without);
    else expect(skills.filter((other) => without.includes(other))).toHaveLength(2);
  }
});

test.each(POSITIONS)("the combo of a %s is a loop of its four most useful skills", (position) => {
  const useless = SKILLS_OF[position].toSorted((a, b) => WEIGHTS[position][a]! - WEIGHTS[position][b]!)[0]!;
  expect(nextInCombo(position, useless)).toBeNull();
  expect(nextInCombo(position, null)).toBeNull();
  const seen = [SKILLS_OF[position].find((skill) => skill !== useless)!];
  for (let link = 1; link < 4; link++) seen.push(nextInCombo(position, seen.at(-1)!)!);
  expect(new Set(seen).size).toBe(4);
  expect(nextInCombo(position, seen.at(-1)!)).toBe(seen[0]);
});

test("positions have different combos", () => {
  expect(new Set(POSITIONS.map((position) => SKILLS.map((skill) => nextInCombo(position, skill)).join())).size).toBe(POSITIONS.length);
});

test("the choice of the training makes, grows or breaks the combo", () => {
  const next = nextInCombo("forward", "shooting")!;
  const wrong = SKILLS_OF.forward.find((skill) => skill !== next && nextInCombo("forward", skill) !== null)!;
  const useless = SKILLS_OF.forward.find((skill) => nextInCombo("forward", skill) === null)!;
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

test("ten energy give fewer and fewer points up to 30, then always two", () => {
  const gains = [[10, 5], [15, 4], [19, 3], [25, 2.5], [30, 2], [99, 2], [1000, 2], [10_000, 2]] as const;
  for (const [level, points] of gains) expect(trainingThousandths(level, 10), String(level)).toBe(points * 1000);
  // The next points of a long training are already harder.
  expect(trainingThousandths(14, 10)).toBe(1000 + 0.8 * 4000);
});

test("the more energy a training takes, the more each energy gives", () => {
  expect([5, 10, 15, 20].map((energy) => trainingThousandths(40, energy))).toEqual([900, 2000, 3300, 4800]);
  for (const level of [10, 25, 40, 70]) for (const energy of [10, 15, 20, 30, 40]) {
    expect(trainingThousandths(level, energy), `${level} ${energy}`).toBeGreaterThan(trainingThousandths(level, energy - 5));
  }
  expect(trainingThousandths(40, 10, 0.5)).toBe(3000);
});

test("a minute takes one energy, two for stamina", () => {
  expect([trainingEnergy("shooting", 10), trainingEnergy("stamina", 10)]).toEqual([10, 20]);
});

test("trainings last from 5 to 20 minutes, and ten minutes pay the most for their energy", () => {
  const sessions = Array.from({ length: 200 }, (_, index) => drawSession(createRandom(`session ${index}`), 1));
  expect([...new Set(sessions.map(({ minutes }) => minutes))].toSorted((a, b) => a - b)).toEqual([5, 10, 15, 20]);
  const best = sessions.toSorted((a, b) => b.coins / b.minutes - a.coins / a.minutes)[0]!;
  expect(best.minutes).toBe(10);
  for (const { coins } of sessions) expect(coins).toBeGreaterThan(0);
});

test("a good coach makes trainings less tiring", () => {
  expect(trainingEnergy("shooting", 15, 0.005)).toBe(14.93);
  expect(trainingEnergy("stamina", 10, 0.5)).toBe(10);
});

test("a training gives whole points, at least one, and the rest counts for the next one", () => {
  expect(wholePoints(0, 5000)).toEqual({ points: 5, left: 0 });
  expect(wholePoints(700, 2500)).toEqual({ points: 3, left: 200 });
  expect(wholePoints(0, 900)).toEqual({ points: 1, left: 0 });
  // In the long run, as much as without rounding.
  let [skill, left] = [0, 0];
  for (let index = 0; index < 100; index++) {
    const given = wholePoints(left, 2200);
    skill += given.points;
    ({ left } = given);
  }
  expect(skill).toBe(220);
});

test("trainings pay more with popularity, and a day of energy always less than a night of work", () => {
  const pay = (level: number, index: number) => drawSession(createRandom(`session ${index}`), level);
  for (let index = 0; index < 50; index++) {
    for (const [level, next] of [[1, 5], [5, 10], [10, 50], [50, 300]] as const) expect(pay(next, index).coins).toBeGreaterThan(pay(level, index).coins);
    for (const level of [1, 10, 50, 300]) {
      const { minutes, coins } = pay(level, index);
      const day = coins * SETTINGS.energyPerDay / trainingEnergy("shooting", minutes);
      expect(day).toBeLessThan(SETTINGS.jobs.maxHours * SETTINGS.jobs.coinsPerHour * payAt(level));
    }
  }
});

test("a beginner can pay for a garment with three trainings of a quarter of an hour, or three hours of work", () => {
  const { coins } = SETTINGS.training.sessions.find(({ minutes }) => minutes === 15)!;
  expect(3 * coins).toBeGreaterThanOrEqual(SETTINGS.gear.basePrice);
  expect(3 * SETTINGS.jobs.coinsPerHour).toBeGreaterThanOrEqual(SETTINGS.gear.basePrice);
});

test("one draw out of ten has a star, on any of its offers", () => {
  const stars = Array.from({ length: 10_000 }, (_, index) => drawStar(createRandom(`star ${index}`))).filter((star) => star !== null);
  expect(stars.length / 10_000).toBeCloseTo(0.1, 1);
  expect([...new Set(stars)].toSorted()).toEqual([0, 1, 2]);
});
