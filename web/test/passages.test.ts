import { expect, test } from "vitest";
import { FORMATION } from "../../server/src/game/formation.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { MATCH } from "./helpers/match.ts";
import { BEAT, BEATS, foulOf, liveRate, passageAfter, passageAt, passageOf, type Passage } from "../src/matches/passages.ts";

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

test("whoever has the ball always takes it towards the goal they attack, whatever came before", () => {
  const ways = { home: 1, away: -1 };
  const actions = ["goal", "save", "miss", "block", "woodwork"] as const;
  let before: Passage = passages[0]!;
  const go = (passage: Passage) => {
    const { carrier: { side }, ball, end, result } = passage;
    // A goal is followed by a kick-off.
    const from = before.result === "goal" ? 50 : before.end;
    if (passage.foul && before.result === "foul") expect(ball).toBe(before.end);
    else expect((ball - from) * ways[side], JSON.stringify([before, passage])).toBeGreaterThanOrEqual(5);
    for (const place of [ball, end]) expect(Math.abs(place - 50)).toBeLessThanOrEqual(40);
    if (result === "lost" || result === "block") expect((ball - end) * ways[side]).toBeGreaterThan(0);
    else expect(end).toBe(ball);
    before = passage;
  };
  for (let step = 1; step < 1500; step++) {
    go(passageAfter(MATCH, step, before));
    if (step % 3) continue;
    const moment = { minute: 9, side: step % 2 ? "home" : "away", action: actions[step % 5]!, line: step % 12, actor: 9, rival: 0, ...(step % 4 === 0 && step % 5 !== 3 && { foul: { by: 3, line: 1 } }) } as const;
    const foul = foulOf(moment, before);
    if (foul) go(foul);
    go(passageOf(moment, before));
  }
});

test("a match starts with the referee, in the middle", () => {
  expect(passages[0]).toMatchObject({ shot: "kickOff", result: "pass", rival: null, ball: 50 });
  expect(passages.slice(1).filter(({ shot }) => shot === "kickOff")).toEqual([]);
});

test("some passes go past an opponent, and nothing else does", () => {
  const past = passages.filter(({ beaten }) => beaten);
  expect(past.length).toBeGreaterThan(10);
  for (const { beaten, carrier, result } of past) {
    expect(result).toBe("pass");
    expect(beaten!.side).not.toBe(carrier.side);
  }
  expect(passages.some(({ beaten, result }) => result === "pass" && !beaten)).toBe(true);
});

test("everybody sees the same passages, which change from one match to the next", () => {
  expect(STEPS.map((step) => passageAt(MATCH, step))).toEqual(passages);
  expect(STEPS.map((step) => passageAt({ ...MATCH, id: 8 }, step))).not.toEqual(passages);
});

test("a moment opposes its two players near the goal under attack", () => {
  const moment = { minute: 9, side: "away", action: "save", line: 5, actor: 9, rival: 0 } as const;
  const middle = passages[0]!;
  expect(passageOf(moment, middle)).toEqual({ carrier: { side: "away", place: 9 }, rival: { side: "home", place: 0 }, result: "save", beaten: null, foul: false, shot: "close", wall: [], ball: 10, end: 10 });
  expect(passageOf({ ...moment, side: "home", action: "goal", line: 3 }, middle).ball).toBe(90);
});

test("some balls are lost to a shoulder charge, others without", () => {
  const lost = passages.filter(({ result }) => result === "lost");
  expect(new Set(lost.map(({ shot }) => shot))).toEqual(new Set(["tackle", "close"]));
  expect(passages.slice(1).filter(({ result, shot }) => result !== "lost" && shot !== "close")).toEqual([]);
});

test("a chance after a foul is a free kick, with a wall in front of the goalkeeper", () => {
  const moment = { minute: 9, side: "home", action: "goal", line: 0, actor: 9, rival: 0 } as const;
  expect(passageOf(moment, passages[0]!)).toMatchObject({ shot: "close", foul: false, wall: [] });
  const { shot, foul, wall } = passageOf({ ...moment, foul: { by: 3, line: 1 } }, passages[0]!);
  expect([shot, foul]).toEqual(["freeKick", true]);
  expect(new Set(wall).size).toBe(4);
  for (const place of wall) expect(FORMATION[place]).toMatch(/defender|midfielder/);
});

test("the foul itself opposes the shooter and the offender", () => {
  const moment = { minute: 9, side: "home", action: "goal", line: 0, actor: 9, rival: 0 } as const;
  expect(foulOf(moment, passages[0]!)).toBeNull();
  expect(foulOf({ ...moment, foul: { by: 3, line: 1 } }, passages[0]!)).toMatchObject({ carrier: { side: "home", place: 9 }, rival: { side: "away", place: 3 }, result: "foul", foul: true });
});

test("a blocked attack is a shoulder charge, unless the commentary tells otherwise", () => {
  const block = { minute: 9, side: "home", action: "block", actor: 9, rival: 2 } as const;
  expect(passageOf({ ...block, line: 11 }, passages[0]!).shot).toBe("tackle");
  // "Stopped with the belly."
  expect(passageOf({ ...block, line: 2 }, passages[0]!).shot).toBe("close");
});

test.each([SETTINGS.match.welcomeSeconds, SETTINGS.match.clubSeconds])("in a match of %d seconds, a moment is over before the next one", (seconds) => {
  const rate = liveRate({ kickOff: new Date(0).toISOString(), endsAt: new Date(seconds * 1000).toISOString() });
  expect(BEAT * BEATS.moment / rate).toBeLessThanOrEqual(seconds * 1000 * SETTINGS.match.readingTime);
  // League matches and friendlies are long enough for the pace of the original.
  if (seconds === SETTINGS.match.clubSeconds) expect(rate).toBe(1);
});
