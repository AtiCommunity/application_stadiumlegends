import { expect, test } from "vitest";
import type { MatchEnd, Moment } from "../../server/src/api.ts";
import { recapOf } from "../src/matches/recap.ts";

const moment = (minute: number, side: Moment["side"], action: Moment["action"], actor = 8): Moment => ({ minute, side, action, actor, rival: 0, line: 0 });
const SIX = Array<number>(11).fill(6);
const graded = (place: number, grade: number) => SIX.map((six, index) => (index === place ? grade : six));
const end = (home: number[], away: number[]): MatchEnd => ({ line: 0, grades: [home, away], possession: null, duels: null, reward: null });

test("names each scorer once, with every minute", () => {
  const { scorers } = recapOf({ score: [3, 0], moments: [moment(3, "home", "goal", 9), moment(20, "home", "goal"), moment(50, "away", "miss"), moment(70, "home", "goal", 9)] }, end(SIX, SIX));
  expect(scorers).toEqual({ home: [{ place: 9, minutes: [3, 70] }, { place: 8, minutes: [20] }], away: [] });
});

test("counts what each side did", () => {
  const { figures } = recapOf({ score: [1, 0], moments: [moment(1, "home", "goal"), moment(2, "home", "save"), moment(3, "home", "block"), moment(4, "away", "woodwork"), moment(5, "away", "save")] }, end(SIX, SIX));
  expect(figures).toEqual({ possession: null, chances: [3, 2], target: [2, 1], conversion: [33, 0], duels: null });
});

test("the best player has the best grade, then the victory, then the goals", () => {
  const moments = [moment(1, "away", "goal", 7)];
  expect(recapOf({ score: [0, 1], moments }, end(graded(2, 8), SIX)).best).toEqual({ side: "home", place: 2, grade: 8 });
  expect(recapOf({ score: [0, 1], moments }, end(graded(2, 8), graded(5, 8))).best).toEqual({ side: "away", place: 5, grade: 8 });
  expect(recapOf({ score: [0, 1], moments }, end(SIX, SIX)).best).toEqual({ side: "away", place: 7, grade: 6 });
});

test("names who won and who lost the most duels, never somebody without any", () => {
  const played = { ...end(SIX, SIX), possession: [60, 40] as [number, number], duels: [[[0, 0], [4, 2], [1, 3]], [[0, 0], [5, 3], [0, 2]]] as MatchEnd["duels"] };
  const { duels, figures } = recapOf({ score: [0, 0], moments: [] }, played);
  expect(duels).toEqual({ strongest: { side: "away", place: 1, won: 5, lost: 3 }, weakest: { side: "away", place: 2, won: 0, lost: 2 } });
  expect(figures).toMatchObject({ possession: [60, 40], duels: [5, 5] });
  expect(recapOf({ score: [0, 0], moments: [] }, end(SIX, SIX)).duels).toBeNull();
});
