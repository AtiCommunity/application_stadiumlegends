import { expect, test } from "vitest";
import type { Action, Moment, PlayedMatch } from "../../src/game/match.ts";
import { addRecords, NO_RECORD, recordOf } from "../../src/game/record.ts";

const moment = (side: "home" | "away", action: Action, actor: number, rival: number): Moment => ({ minute: 1, side, action, line: 0, actor, rival });
const MATCH = {
  score: [2, 0] as [number, number],
  moments: [
    moment("home", "goal", 9, 0), moment("home", "goal", 9, 0), moment("home", "miss", 9, 0), moment("home", "block", 9, 2),
    moment("home", "save", 5, 0), moment("away", "save", 9, 0), moment("away", "save", 10, 0), moment("away", "block", 9, 2),
  ],
};

test("a forward has their goals and the shots that no defender stopped", () => {
  expect(recordOf(MATCH, "home", 9, "forward")).toEqual({ ...NO_RECORD, won: 1, goals: 2, shots: 3 });
  // The one at the same place on the other side.
  expect(recordOf(MATCH, "away", 9, "forward")).toEqual({ ...NO_RECORD, lost: 1, shots: 1 });
});

test("a goalkeeper has their saves, a defender the attacks they stopped, and both the matches without a goal against", () => {
  expect(recordOf(MATCH, "home", 0, "goalkeeper")).toEqual({ ...NO_RECORD, won: 1, saves: 2, cleanSheets: 1 });
  expect(recordOf(MATCH, "home", 2, "defender")).toEqual({ ...NO_RECORD, won: 1, blocks: 1, cleanSheets: 1 });
  expect(recordOf(MATCH, "away", 0, "goalkeeper")).toEqual({ ...NO_RECORD, lost: 1, saves: 1 });
});

test("a draw without goals", () => {
  expect(recordOf({ score: [0, 0], moments: [] }, "away", 6, "midfielder")).toEqual({ ...NO_RECORD, drawn: 1 });
});

test("duels won, and the passes and dribbles that led to a shot", () => {
  const moments = (["pass", "pass", "dribble", "run"] as const).map((way, index) => ({ ...moment("away", index === 0 ? "block" : "miss", 9, 2), way }));
  const duels = [3, 5].map((won) => Array.from({ length: 11 }, (_, place) => [won + place, 1])) as NonNullable<PlayedMatch["duels"]>;
  expect(recordOf({ score: [1, 0], moments, duels }, "away", 9, "forward")).toEqual({ ...NO_RECORD, lost: 1, shots: 3, duelsWon: 14, passes: 1, dribbles: 1 });
});

test("records add up", () => {
  expect(addRecords({ ...NO_RECORD, won: 1, goals: 2 }, { ...NO_RECORD, lost: 1, goals: 1 })).toEqual({ ...NO_RECORD, won: 1, lost: 1, goals: 3 });
});
