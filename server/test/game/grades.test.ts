import { expect, test } from "vitest";
import { matchReward } from "../../src/game/grades.ts";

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
