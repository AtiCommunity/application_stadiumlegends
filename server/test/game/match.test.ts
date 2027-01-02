import { expect, test } from "vitest";
import { OPEN_PLAY } from "../../src/content/commentary.ts";
import { FORMATION, FORMATIONS, type Formation } from "../../src/game/formation.ts";
import { ACTIONS, playMatch, type Lineup, type PlayedMatch } from "../../src/game/match.ts";
import { knownTactics, TACTICS, type Tactic } from "../../src/game/tactics.ts";
import { PASSING_STYLES, TACKLING_STYLES, type Styles } from "../../src/game/styles.ts";
import { SKILLS, type Skills } from "../../src/game/skills.ts";
import type { Position } from "../../src/look.ts";

const MATCHES = 4000;

/** Eleven players of the same strength, except those of the positions given. */
const side = (strength: number, others: Partial<Record<Position, number>> = {}, formation: Formation = "4-3-3"): Lineup =>
  ({ players: FORMATIONS[formation].map((position, index) => ({ name: `Player ${index}`, position, strength: others[position] ?? strength })) });

const play = (home: Lineup, away: Lineup, count = MATCHES): PlayedMatch[] =>
  Array.from({ length: count }, (_, index) => playMatch(home, away, `seed ${index}`));
const share = (matches: PlayedMatch[], kept: (match: PlayedMatch) => boolean) => matches.filter(kept).length / matches.length;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

const equal = play(side(100), side(100));

test("a side has 1 goalkeeper, 4 defenders, 3 midfielders and 3 forwards", () => {
  const count = (position: Position) => FORMATION.filter((other) => other === position).length;
  expect([count("goalkeeper"), count("defender"), count("midfielder"), count("forward")]).toEqual([1, 4, 3, 3]);
});

test("the same line-ups and seed always give the same match", () => {
  expect(playMatch(side(80), side(90), "a")).toEqual(playMatch(side(80), side(90), "a"));
  expect(playMatch(side(80), side(90), "a")).not.toEqual(playMatch(side(80), side(90), "b"));
});

test("10 to 14 moments, in order, from minute 1 to 90", () => {
  expect(new Set(equal.map(({ moments }) => moments.length))).toEqual(new Set([10, 11, 12, 13, 14]));
  for (const { moments } of equal) {
    const minutes = moments.map(({ minute }) => minute);
    expect(minutes).toEqual([...new Set(minutes)].toSorted((a, b) => a - b));
    expect(minutes[0]).toBeGreaterThanOrEqual(1);
    expect(minutes.at(-1)).toBeLessThanOrEqual(90);
  }
});

test("the score is the number of goals of each side", () => {
  for (const { moments, score } of equal) {
    expect(score).toEqual((["home", "away"] as const).map((team) => moments.filter(({ side: by, action }) => by === team && action === "goal").length));
  }
});

test("anybody attacks, anybody but a goalkeeper blocks, goalkeepers save", () => {
  for (const { moments } of equal) {
    for (const { action, actor, rival } of moments) {
      expect(FORMATION[actor]).toBeTruthy();
      expect(FORMATION[rival] === "goalkeeper").toBe(action !== "block");
    }
  }
  const blockers = equal.flatMap(({ moments }) => moments.filter(({ action }) => action === "block").map(({ rival }) => FORMATION[rival]));
  const part = (position: Position) => blockers.filter((other) => other === position).length / blockers.length;
  expect(part("defender")).toBeGreaterThan(0.6);
  for (const position of ["midfielder", "forward"] as const) expect(part(position)).toBeGreaterThan(0.02);
  for (const action of ACTIONS) expect(share(equal, ({ moments }) => moments.some((moment) => moment.action === action))).toBeGreaterThan(0.2);
});

test("no line is used twice for the same action in a match", () => {
  for (const { moments, opening, halfTime, final } of equal) {
    const lines = moments.map(({ action, line, report }) => `${report} ${action} ${line}`);
    expect(new Set(lines).size).toBe(lines.length);
    for (const { line } of moments) expect(line >= 0 && line < 12 && Number.isInteger(line)).toBe(true);
    for (const line of [opening, halfTime, final]) expect(line >= 0 && line < 6 && Number.isInteger(line)).toBe(true);
  }
});

test("equal sides win equally often, and some matches are draws", () => {
  const draws = share(equal, ({ score: [home, away] }) => home === away);
  expect(draws).toBeGreaterThan(0.15);
  expect(draws).toBeLessThan(0.35);
  const home = share(equal, ({ score }) => score[0] > score[1]) / (1 - draws);
  expect(home).toBeGreaterThan(0.47);
  expect(home).toBeLessThan(0.53);
});

test("a side 20% stronger wins about 65% of the matches, at home or away", () => {
  const home = share(play(side(120), side(100)), ({ score }) => score[0] > score[1]);
  const away = share(play(side(50), side(60)), ({ score }) => score[1] > score[0]);
  for (const wins of [home, away]) {
    expect(wins).toBeGreaterThan(0.6);
    expect(wins).toBeLessThan(0.7);
  }
});

test("surprises need sides that are close: three times stronger wins practically always, and clearly", () => {
  const matches = play(side(300), side(100), 2000);
  expect(share(matches, ({ score }) => score[0] > score[1])).toBeGreaterThan(0.995);
  expect(mean(matches.map(({ score }) => score[0] - score[1]))).toBeGreaterThan(4);
});

test("better midfielders attack more often, a better goalkeeper concedes less, better defenders block more", () => {
  const count = (matches: PlayedMatch[], kept: (moment: PlayedMatch["moments"][number]) => boolean) =>
    mean(matches.map(({ moments }) => moments.filter(kept).length));
  const against = (others: Partial<Record<Position, number>>) => play(side(100, others), side(100), 2000);
  expect(count(against({ midfielder: 130 }), ({ side: by }) => by === "home")).toBeGreaterThan(count(equal, ({ side: by }) => by === "home") + 0.5);
  expect(mean(against({ goalkeeper: 130 }).map(({ score }) => score[1]))).toBeLessThan(mean(equal.map(({ score }) => score[1])) - 0.1);
  expect(count(against({ defender: 130 }), ({ side: by, action }) => by === "away" && action === "block"))
    .toBeGreaterThan(count(equal, ({ side: by, action }) => by === "away" && action === "block") + 0.1);
});

test("very unequal sides, or sides without any strength, still give a plausible score", () => {
  for (const [home, away] of [[10_000, 1], [0, 0], [0, 500]] as const) {
    for (const { score, grades } of play(side(home), side(away), 1000)) {
      expect(score[0] + score[1]).toBeLessThan(10);
      expect(Math.abs(score[0] - score[1])).toBeLessThanOrEqual(5);
      for (const grade of grades.flat()) expect(grade >= 1 && grade <= 10).toBe(true);
    }
  }
});

test("grades go from 1 to 10 by halves, and are around 6 in an ordinary match", () => {
  const grades = equal.flatMap((match) => match.grades.flat());
  for (const grade of grades) expect(grade >= 1 && grade <= 10 && Number.isInteger(grade * 2)).toBe(true);
  expect(mean(grades)).toBeGreaterThan(5.5);
  expect(mean(grades)).toBeLessThan(6.5);
  expect(new Set(grades).size).toBeGreaterThan(8);
});

test("scorers, goalkeepers who save and stronger players are graded above their team", () => {
  const above = (match: PlayedMatch, team: 0 | 1, index: number) => match.grades[team][index]! - mean(match.grades[team]);
  const scorers = equal.flatMap((match) => match.moments.filter(({ action }) => action === "goal").map(({ side: by, actor }) => above(match, by === "home" ? 0 : 1, actor)));
  const savers = equal.flatMap((match) => match.moments.filter(({ action }) => action === "save").map(({ side: by, rival }) => above(match, by === "home" ? 1 : 0, rival)));
  expect(mean(scorers)).toBeGreaterThan(0.5);
  expect(mean(savers)).toBeGreaterThan(0);
  const star = side(100);
  star.players[6]!.strength = 150;
  expect(mean(play(star, side(100), 1000).map((match) => above(match, 0, 6)))).toBeGreaterThan(0.2);
});

const NAMES = Object.keys(FORMATIONS) as Formation[];

test.each(NAMES)("%s has the players that it says, and only they block", (formation) => {
  const positions = FORMATIONS[formation];
  const count = (position: Position) => positions.filter((other) => other === position).length;
  expect(positions).toHaveLength(11);
  expect(positions[0]).toBe("goalkeeper");
  expect([count("defender"), count("midfielder"), count("forward")].join("-")).toBe(formation);
  for (const { moments } of play(side(100, {}, formation), side(100), 300)) for (const { side: by, action, actor, rival } of moments) {
    if (by === "home") expect(positions[actor]).toBeTruthy();
    else expect(positions[rival] === "goalkeeper").toBe(action !== "block");
  }
});

test.each(NAMES)("between equals, %s is as good as 4-3-3", (formation) => {
  const matches = play(side(100, {}, formation), side(100), 8000);
  const won = share(matches, ({ score }) => score[0] > score[1]);
  const lost = share(matches, ({ score }) => score[0] < score[1]);
  expect(Math.abs(won - lost)).toBeLessThan(0.05);
});

test("more midfielders attack more often, more defenders concede less", () => {
  const attacks = (formation: Formation) => mean(play(side(100, {}, formation), side(100)).map(({ moments }) => moments.filter(({ side: by }) => by === "home").length));
  const conceded = (formation: Formation) => mean(play(side(100, {}, formation), side(100)).map(({ score }) => score[1]));
  expect(attacks("3-5-2")).toBeGreaterThan(attacks("4-3-3") + 0.2);
  expect(conceded("5-3-2")).toBeLessThan(conceded("4-3-3") - 0.05);
});

const playing = (tactic: Tactic): Lineup => ({ ...side(100), tactic });

test.each(TACTICS.filter((tactic) => tactic !== "total"))("between equals, %s is as good as balanced", (tactic) => {
  const matches = play(playing(tactic), side(100), 8000);
  expect(Math.abs(share(matches, ({ score }) => score[0] > score[1]) - share(matches, ({ score }) => score[0] < score[1]))).toBeLessThan(0.05);
});

test("total football helps a little, possession attacks more, and a defensive match has fewer goals", () => {
  const wins = (matches: PlayedMatch[]) => share(matches, ({ score }) => score[0] > score[1]) - share(matches, ({ score }) => score[0] < score[1]);
  const total = wins(play(playing("total"), side(100), 8000));
  expect(total).toBeGreaterThan(0.02);
  expect(total).toBeLessThan(0.12);
  const attacks = (matches: PlayedMatch[]) => mean(matches.map(({ moments }) => moments.filter(({ side: by }) => by === "home").length));
  expect(attacks(play(playing("possession"), side(100)))).toBeGreaterThan(attacks(equal) + 0.2);
  const goals = (tactic: Tactic) => mean(play(playing(tactic), side(100)).map(({ score }) => score[0] + score[1]));
  expect(goals("defensive")).toBeLessThan(goals("attacking") - 0.3);
});

test("the coach teaches the tactics one after another", () => {
  expect([0, 5, 29, 50].map((level) => knownTactics(level).length)).toEqual([1, 2, 4, 6]);
});

const styled = (styles: Partial<Styles>): Lineup => ({ players: side(100).players.map((player) => ({ ...player, ...styles })) });
/** What the home side does on average in a match, of each action. */
const perMatch = (matches: PlayedMatch[], team: "home" | "away", action: string) =>
  mean(matches.map(({ moments }) => moments.filter((moment) => moment.side === team && moment.action === action).length));

test("between equals, every way to pass and to tackle scores and concedes as much as another", () => {
  for (const passingStyle of PASSING_STYLES) for (const tacklingStyle of TACKLING_STYLES) {
    const matches = play(styled({ passingStyle, tacklingStyle }), side(100));
    const goals = (team: "home" | "away") => perMatch(matches, team, "goal") / perMatch(equal, team, "goal");
    expect(goals("home"), `${passingStyle} ${tacklingStyle}`).toBeGreaterThan(0.93);
    expect(goals("home"), `${passingStyle} ${tacklingStyle}`).toBeLessThan(1.07);
    expect(goals("away"), `${passingStyle} ${tacklingStyle}`).toBeGreaterThan(0.93);
    expect(goals("away"), `${passingStyle} ${tacklingStyle}`).toBeLessThan(1.07);
  }
}, 20_000);

test("long passes go past the defenders but miss more, hard tackles stop more attacks", () => {
  const passing = (passingStyle: Styles["passingStyle"]) => play(styled({ passingStyle }), side(100));
  const [short, long] = [passing("short"), passing("long")];
  expect(perMatch(long, "home", "block")).toBeLessThan(0.8 * perMatch(short, "home", "block"));
  expect(perMatch(long, "home", "miss")).toBeGreaterThan(1.3 * perMatch(short, "home", "miss"));
  const tackling = (tacklingStyle: Styles["tacklingStyle"]) => play(styled({ tacklingStyle }), side(100));
  expect(perMatch(tackling("hard"), "away", "block")).toBeGreaterThan(1.3 * perMatch(tackling("soft"), "away", "block"));
});

const won = (match: PlayedMatch, team: 0 | 1) => match.duels![team].reduce((sum, [own]) => sum + own, 0);
const lost = (match: PlayedMatch, team: 0 | 1) => match.duels![team].reduce((sum, [, other]) => sum + other, 0);

test("each duel has one winner and one loser, and goalkeepers have none", () => {
  for (const match of equal) {
    expect(match.duels!.map((team) => team.length)).toEqual([11, 11]);
    expect([won(match, 0), lost(match, 0)]).toEqual([lost(match, 1), won(match, 1)]);
    expect(won(match, 0) + lost(match, 0)).toBeGreaterThanOrEqual(40);
    // But for those who go up the pitch.
    const stopped = (team: "home" | "away") => match.moments.filter(({ side: by, action, actor }) => by === team && action === "block" && actor === 0).length;
    expect(match.duels!.map(([goalkeeper]) => goalkeeper)).toEqual([[0, stopped("home")], [0, stopped("away")]]);
  }
});

test("a tackle that stops a chance is a duel won", () => {
  for (const { moments, duels } of equal) {
    for (const { side: by, action, actor, rival } of moments.filter((moment) => moment.action === "block")) {
      const [own, other] = by === "home" ? duels! : duels!.toReversed();
      expect([action, own![actor]![1] > 0, other![rival]![0] > 0]).toEqual(["block", true, true]);
    }
  }
});

test("possession is shared between equals, and goes to the stronger side", () => {
  const home = (matches: PlayedMatch[]) => mean(matches.map(({ possession }) => possession![0]));
  for (const { possession } of equal) expect(possession![0] + possession![1]).toBe(100);
  expect(home(equal)).toBeGreaterThan(49);
  expect(home(equal)).toBeLessThan(51);
  const stronger = play(side(130), side(100), 500);
  expect(home(stronger)).toBeGreaterThan(55);
  expect(mean(stronger.map((match) => won(match, 0) - won(match, 1)))).toBeGreaterThan(5);
});

const fouls = (match: PlayedMatch) => match.moments.filter(({ foul }) => foul);

test("some chances are free kicks, after the foul of a defender", () => {
  const count = mean(equal.map((match) => fouls(match).length));
  expect(count).toBeGreaterThan(1);
  expect(count).toBeLessThan(4);
  for (const match of equal) {
    const lines = fouls(match).map(({ foul }) => foul!.line);
    expect(new Set(lines).size).toBe(lines.length);
    for (const { action, line, foul, report } of fouls(match)) {
      expect(action).not.toBe("block");
      if (report) expect(report).toBe("long");
      else expect(OPEN_PLAY[action]).not.toContain(line);
      expect(FORMATION[foul!.by]).toBe("defender");
      expect(foul!.line >= 0 && foul!.line < 12).toBe(true);
    }
  }
});

test("hard tackles make more fouls, soft ones fewer", () => {
  const styled = (tacklingStyle: Styles["tacklingStyle"]): Lineup => ({ players: side(100).players.map((player) => ({ ...player, tacklingStyle })) });
  const [soft, normal, hard] = TACKLING_STYLES.map((style) => mean(play(styled(style), styled(style), 500).map((match) => fouls(match).length)));
  expect(soft).toBeLessThan(normal!);
  expect(normal).toBeLessThan(hard!);
});

const many = play(side(100), side(100), 20_000);
const all = many.flatMap(({ moments }) => moments);

test("every position scores, the further from the goal the less often", () => {
  const goals = (position: Position) => all.filter(({ action, actor }) => action === "goal" && FORMATION[actor] === position).length / many.length;
  const [goalkeeper, defender, midfielder, forward] = (["goalkeeper", "defender", "midfielder", "forward"] as const).map(goals);
  expect(forward).toBeGreaterThan(midfielder!);
  expect(midfielder).toBeGreaterThan(defender!);
  expect(defender).toBeGreaterThan(goalkeeper!);
  // One of the two goalkeepers, every 15 to 30 matches.
  expect(goalkeeper).toBeGreaterThan(1 / 30);
  expect(goalkeeper).toBeLessThan(1 / 12);
});

test("a goalkeeper shoots from home, or goes up the pitch and has more opponents to beat", () => {
  const blocked = (kept: (moment: PlayedMatch["moments"][number]) => boolean) => {
    const among = all.filter(kept);
    return among.filter(({ action }) => action === "block").length / among.length;
  };
  expect(blocked(({ kind }) => kind === "clearance")).toBe(0);
  expect(blocked(({ report }) => report === "keeper")).toBeGreaterThan(1.8 * blocked(({ actor, kind }) => FORMATION[actor] === "forward" && kind !== "empty"));
  for (const { kind, report, actor } of all) expect(kind === "clearance" || report === "keeper").toBe(kind !== "empty" && actor === 0);
});

test("whoever stops a goalkeeper far from home may shoot at the empty goal, and nobody saves it", () => {
  let empty = 0;
  let stopped = 0;
  for (const { moments } of many) moments.forEach((moment, index) => {
    const before = moments[index - 1];
    if (before?.report === "keeper" && before.action === "block") stopped++;
    if (moment.kind !== "empty") return;
    empty++;
    expect(before).toMatchObject({ report: "keeper", action: "block", actor: moment.rival, rival: moment.actor });
    expect(moment.side).not.toBe(before!.side);
    expect(["goal", "miss", "woodwork"]).toContain(moment.action);
  });
  expect(empty / stopped).toBeGreaterThan(0.5);
  expect(empty / stopped).toBeLessThan(0.7);
});

test("a goalkeeper with great clearances scores more often from home", () => {
  const scored = (clearances: number) => {
    const home = side(100);
    home.players[0]!.skills = { ...Object.fromEntries(SKILLS.map((skill) => [skill, 20])) as Skills, clearances };
    return play(home, side(100), 20_000).flatMap(({ moments }) => moments).filter((moment) => moment.side === "home" && moment.kind === "clearance" && moment.action === "goal").length;
  };
  expect(scored(40)).toBeGreaterThan(1.3 * scored(20));
}, 20_000);
