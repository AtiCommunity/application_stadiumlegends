import { expect, test } from "vitest";
import { KINDS, skillOf, WAYS } from "../../src/game/actions.ts";
import { FORMATION } from "../../src/game/formation.ts";
import { playMatch, type Lineup, type PlayedMatch } from "../../src/game/match.ts";
import { SETTINGS } from "../../src/game/settings.ts";
import { SKILLS, SKILLS_OF, STARTING_SKILLS, talentPoints, WEIGHTS, type Skill, type Skills } from "../../src/game/skills.ts";
import { POSITIONS, type Position } from "../../src/look.ts";

const LEVEL = 100;

/** Everybody has the same skills, except one position. */
const side = (position?: Position, changes: Partial<Skills> = {}): Lineup => ({
  players: FORMATION.map((other, index) => {
    const skills = { ...Object.fromEntries(SKILLS.map((skill) => [skill, LEVEL])), ...other === position && changes } as Skills;
    return { name: `Player ${index}`, position: other, skills, strength: talentPoints(skills, other) / 20 };
  }),
});
const play = (home: Lineup, count: number) => Array.from({ length: count }, (_, index) => playMatch(home, side(), `seed ${index}`));
const lead = (matches: PlayedMatch[]) => matches.reduce((sum, { score }) => sum + score[0] - score[1], 0) / matches.length;

test("what a skill brings in a match is close to its weight in the talent, for every skill of every position", () => {
  for (const position of POSITIONS) {
    const gains = SKILLS_OF[position].map((skill) => lead(play(side(position, { [skill]: 1.6 * LEVEL }), 2500)) - lead(play(side(position, { [skill]: LEVEL / 1.6 }), 2500)));
    const all = gains.reduce((sum, gain) => sum + gain, 0);
    SKILLS_OF[position].forEach((skill, index) => {
      const part = 100 * gains[index]! / all;
      expect(part, `${skill} of a ${position}`).toBeGreaterThan(0);
      expect(Math.abs(part - WEIGHTS[position][skill]!), `${skill} of a ${position}: ${part}`).toBeLessThan(15);
    });
  }
}, 60_000);

const moments = (matches: PlayedMatch[], by: "home" | "away") => matches.flatMap((match) => match.moments.filter(({ side: team }) => team === by));
/** How many of these chances are goals, or are stopped. */
const part = (among: PlayedMatch["moments"], action: string) => among.filter((moment) => moment.action === action).length / among.length;

test("a skill only helps with what it is for", () => {
  const ordinary = play(side(), 4000);
  const scored = (matches: PlayedMatch[], by: "home" | "away", kind: string) => part(moments(matches, by).filter((moment) => moment.kind === kind && moment.action !== "block"), "goal");
  const more = (position: Position, skill: Skill, by: "home" | "away", kind: string) => scored(play(side(position, { [skill]: 2 * LEVEL }), 4000), by, kind) - scored(ordinary, by, kind);
  expect(more("forward", "heading", "home", "header")).toBeGreaterThan(0.08);
  expect(Math.abs(more("forward", "heading", "home", "close"))).toBeLessThan(0.03);
  expect(more("goalkeeper", "long_shots", "away", "long")).toBeLessThan(-0.05);
  expect(Math.abs(more("goalkeeper", "long_shots", "away", "close"))).toBeLessThan(0.03);
  expect(more("goalkeeper", "close_shots", "away", "header")).toBeLessThan(-0.04);

  const stopped = (matches: PlayedMatch[], by: "home" | "away", way: string) => part(moments(matches, by).filter((moment) => moment.way === way), "block");
  const against = play(side("defender", { interceptions: 2 * LEVEL }), 4000);
  expect(stopped(against, "away", "pass") - stopped(ordinary, "away", "pass")).toBeGreaterThan(0.05);
  expect(Math.abs(stopped(against, "away", "dribble") - stopped(ordinary, "away", "dribble"))).toBeLessThan(0.03);
}, 20_000);

test("stamina counts above all at the end of a match", () => {
  const goals = (stamina: number, late: boolean) => moments(play(side("forward", { stamina }), 6000), "home").filter(({ minute, action }) => action === "goal" && minute > 45 === late).length;
  expect(goals(2 * LEVEL, true) / goals(LEVEL, true)).toBeGreaterThan(goals(2 * LEVEL, false) / goals(LEVEL, false));
}, 20_000);

test("players do more often what they do best", () => {
  const dribbles = (matches: PlayedMatch[]) => moments(matches, "home").filter(({ way }) => way === "dribble").length;
  expect(dribbles(play(side("forward", { dribbling: 4 * LEVEL }), 1000))).toBeGreaterThan(1.15 * dribbles(play(side(), 1000)));
});

test("a skill outside the five of a position is the closest one, unless it was trained elsewhere", () => {
  for (const position of POSITIONS) for (const skill of SKILLS) {
    const skills = { ...STARTING_SKILLS, ...Object.fromEntries(SKILLS_OF[position].map((own) => [own, 50])) };
    // Nobody but a goalkeeper uses their hands.
    if (position !== "goalkeeper" && ["long_shots", "close_shots", "clearances", "reflexes"].includes(skill)) continue;
    expect(skillOf({ position, strength: 250, skills }, skill), `${skill} of a ${position}`).toBe(50);
  }
  expect(skillOf({ position: "defender", strength: 250, skills: { ...STARTING_SKILLS, shooting: 300 } }, "shooting")).toBe(300);
  expect(skillOf({ position: "defender", strength: 250 }, "tackling")).toBe(50);
});

test("the shares of every mix add up to 1", () => {
  const { ways, kinds, control } = SETTINGS.match.skills;
  const mixes: Partial<Skills>[] = [...WAYS.flatMap((way) => [ways[way].attack, ways[way].defend]), ...KINDS.flatMap((kind) => [kinds[kind].attack, kinds[kind].defend]), ...control.map(({ mix }) => mix)];
  // Nobody saves an empty goal.
  for (const mix of mixes.filter((one) => Object.keys(one).length > 0)) expect(Object.values(mix).reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
  expect(control.reduce((sum, { weight }) => sum + weight, 0)).toBeCloseTo(1);
});
