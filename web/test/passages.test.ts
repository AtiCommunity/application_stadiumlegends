import { expect, test } from "vitest";
import { FORMATION } from "../../server/src/game/formation.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { MATCH } from "./helpers/match.ts";
import { BEATS, beatOf, passageAt, passageOf } from "../src/matches/passages.ts";

const STEPS = Array.from({ length: 200 }, (_, step) => step);
const passages = STEPS.map((step) => passageAt(MATCH, step));

test("whoever wins the ball has it next, otherwise it stays on the same side", () => {
  for (const step of STEPS.slice(1)) {
    const before = passages[step - 1]!;
    const { carrier } = passages[step]!;
    if (before.result === "lost") expect(carrier).toEqual(before.rival);
    else expect(carrier.side).toBe(before.carrier.side);
  }
});

test("duels oppose two sides, away from the goalkeepers, and the ball stays on the pitch", () => {
  for (const { carrier, rival, result, ball } of passages) {
    expect(rival === null).toBe(result === "pass");
    if (rival) expect(rival.side).not.toBe(carrier.side);
    for (const who of [carrier, rival]) if (who) expect(FORMATION[who.place]).toMatch(/defender|midfielder|forward/);
    expect(ball).toBeGreaterThan(0);
    expect(ball).toBeLessThan(100);
  }
  expect(new Set(passages.map(({ result }) => result))).toEqual(new Set(["pass", "kept", "lost"]));
});

test("everybody sees the same passages, which change from one match to the next", () => {
  expect(STEPS.map((step) => passageAt(MATCH, step))).toEqual(passages);
  expect(STEPS.map((step) => passageAt({ ...MATCH, id: 8 }, step))).not.toEqual(passages);
});

test("a moment opposes its two players near the goal under attack", () => {
  const moment = { minute: 9, side: "away", action: "save", line: 1, actor: 9, rival: 0 } as const;
  expect(passageOf(moment)).toEqual({ carrier: { side: "away", place: 9 }, rival: { side: "home", place: 0 }, result: "save", ball: 10 });
  expect(passageOf({ ...moment, side: "home", action: "goal" }).ball).toBe(90);
});

test.each([SETTINGS.match.welcomeSeconds, SETTINGS.match.clubSeconds])("in a match of %d seconds, a moment is over before the next one", (seconds) => {
  const beat = beatOf({ kickOff: new Date(0).toISOString(), endsAt: new Date(seconds * 1000).toISOString() });
  expect(beat * BEATS.moment).toBeLessThanOrEqual(seconds * 1000 * SETTINGS.match.readingTime);
});
