import { expect, test } from "vitest";
import type { Moment } from "../../server/src/api.ts";
import { recapOf } from "../src/matches/recap.ts";

const moment = (minute: number, side: Moment["side"], action: Moment["action"], actor = 8): Moment => ({ minute, side, action, actor, rival: 0, line: 0 });
const SIX = Array<number>(11).fill(6);
const graded = (place: number, grade: number) => SIX.map((six, index) => (index === place ? grade : six));

test("names each scorer once, with every minute", () => {
  const { scorers } = recapOf({ score: [3, 0], moments: [moment(3, "home", "goal", 9), moment(20, "home", "goal"), moment(50, "away", "miss"), moment(70, "home", "goal", 9)] }, [SIX, SIX]);
  expect(scorers).toEqual({ home: [{ place: 9, minutes: [3, 70] }, { place: 8, minutes: [20] }], away: [] });
});

test("counts what each side did, attacking and defending", () => {
  const { figures } = recapOf({ score: [1, 0], moments: [moment(1, "home", "goal"), moment(2, "home", "save"), moment(3, "home", "block"), moment(4, "away", "woodwork"), moment(5, "away", "save")] }, [SIX, SIX]);
  expect(figures).toEqual({ chances: [3, 2], target: [2, 1], saves: [1, 1], tackles: [0, 1] });
});

test("the best player has the best grade, then the victory, then the goals", () => {
  const moments = [moment(1, "away", "goal", 7)];
  expect(recapOf({ score: [0, 1], moments }, [graded(2, 8), SIX]).best).toEqual({ side: "home", place: 2, grade: 8 });
  expect(recapOf({ score: [0, 1], moments }, [graded(2, 8), graded(5, 8)]).best).toEqual({ side: "away", place: 5, grade: 8 });
  expect(recapOf({ score: [0, 1], moments }, [SIX, SIX]).best).toEqual({ side: "away", place: 7, grade: 6 });
});
