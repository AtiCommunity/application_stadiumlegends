import { expect, test } from "vitest";
import { FORMATION } from "../../server/src/game/formation.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { MATCH } from "./helpers/match.ts";
import { attackFrom, BEAT, BEATS, foulOf, lengthOf, passageAfter, passageAt, passageOf, stretchOf, wayTo, type Passage } from "../src/matches/passages.ts";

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
    const from = passage.start;
    if (passage.foul && before.result === "foul") expect(ball).toBe(before.end);
    else expect((ball - from) * ways[side], JSON.stringify([before, passage])).toBeGreaterThan(0.5);
    // Nobody crosses the pitch alone, a long ball does.
    expect((ball - from) * ways[side]).toBeLessThanOrEqual(13);
    for (const place of [ball, end]) expect(Math.abs(place - 50)).toBeLessThanOrEqual(40);
    if (result === "lost" || result === "block") expect((ball - end) * ways[side]).toBeGreaterThan(0);
    else if (result === "pass") expect((end - ball) * ways[side]).toBeCloseTo({ back: 1, short: 7, high: 12, home: 0 }[passage.pass!]);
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

test("a goalkeeper sends the ball far away, and a striker too far from the goal gets a through ball", () => {
  const shot = { minute: 9, side: "home", action: "save", line: 2, actor: 9, rival: 0 } as const;
  const save = passageOf(shot, passages[0]!);
  expect(save).toMatchObject({ start: 83, ball: 90 });
  for (const action of ["save", "goal"] as const) expect(passageAfter(MATCH, 3, { ...save, result: action })).toMatchObject({ carrier: { side: "away" }, start: 38 });
  // Who is close enough runs there.
  expect(passageOf(shot, { ...passages[1]!, end: 84 }).start).toBe(84);
});

test("a replay, where the next attack is known, gives the ball to that side and lets it advance", () => {
  for (const aim of ["home", "away"] as const) {
    let before = passages[0]!;
    for (let step = 1; step < 9; step++) before = passageAfter(MATCH, step, before, { side: aim });
    expect(before.carrier.side).toBe(aim);
    expect((before.end - 50) * (aim === "home" ? 1 : -1)).toBeGreaterThan(20);
  }
});

test("an attack never goes back, nor past the goal", () => {
  for (const id of [1, 2, 3, 4, 5]) {
    let before = passages[0]!;
    for (let step = 1; step < 10; step++) {
      const passage = passageAfter({ ...MATCH, id }, step, before, { side: "home" });
      if (passage.carrier.side === "home") expect(passage.end).toBeGreaterThan(passage.start);
      expect(passage.end).toBeLessThan(96);
      before = passage;
    }
  }
});

test("the further from the goal, the earlier an attack starts", () => {
  const at = (end: number) => ({ ...passages[1]!, result: "kept", end }) as const;
  expect(attackFrom({ side: "home" }, at(38))).toBeGreaterThan(attackFrom({ side: "home" }, at(70)));
  expect(attackFrom({ side: "away" }, at(62))).toBe(attackFrom({ side: "home" }, at(38)));
  // After a goal, from where the goalkeeper sends the ball.
  expect(attackFrom({ side: "home" }, { ...at(90), result: "goal", carrier: { side: "home", place: 9 } })).toBe(attackFrom({ side: "home" }, at(38)));
});

test("duels last longer than the rest", () => {
  const [pass, duel] = (["pass", "lost"] as const).map((result) => stretchOf({ result }));
  expect(duel).toBeGreaterThan(pass!);
});

test("a match starts with the referee, in the middle", () => {
  expect(passages[0]).toMatchObject({ shot: "kickOff", result: "pass", rival: null, ball: 50 });
  expect(passages.slice(1).filter(({ shot }) => shot === "kickOff")).toEqual([]);
});

test("a pass goes to a friend, who has the ball next", () => {
  for (const step of STEPS.slice(1)) {
    const before = passages[step - 1]!;
    const { carrier } = passages[step]!;
    // The referee gives the ball to whoever takes the kick-off.
    if (before.result === "pass") expect(carrier).toEqual(before.receiver);
    if (before.result === "pass" && step > 1) expect(before.receiver).not.toEqual(before.carrier);
    if (before.result === "kept") {
      expect(carrier).toEqual(before.carrier);
      expect(passages[step]!.result).not.toBe("kept");
    }
  }
  expect(new Set(passages.slice(1).map(({ pass }) => pass))).toEqual(new Set([undefined, "short", "high", "back"]));
});

test("in a replay, the ball comes to whoever needs it", () => {
  const before = passages.find(({ result, carrier }, step) => step > 0 && result === "pass" && carrier.place !== 9)!;
  const { side } = before.carrier;
  const pass = passageAfter(MATCH, 5, before, { side, place: before.receiver!.place === 9 ? 8 : 9 });
  expect(pass).toMatchObject({ result: "pass", receiver: { side, place: before.receiver!.place === 9 ? 8 : 9 } });
  expect(passageAfter(MATCH, 5, before, before.receiver).result).toBe("kept");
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
  expect(passageOf(moment, middle)).toMatchObject({ carrier: { side: "away", place: 9 }, rival: { side: "home", place: 0 }, result: "save", beaten: null, foul: false, shot: "close", wall: [], ball: 10, end: 10 });
  expect(passageOf({ ...moment, side: "home", action: "goal", line: 3 }, middle).ball).toBe(90);
});

test("some balls are lost to a shoulder charge, others without", () => {
  const lost = passages.filter(({ result }) => result === "lost");
  expect(new Set(lost.map(({ shot }) => shot))).toEqual(new Set(["tackle", "close", "cut"]));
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

test.each([SETTINGS.match.welcomeSeconds, SETTINGS.match.clubSeconds])("in a match of %d seconds, a moment ends and the ball gets to the next attack in time", (seconds) => {
  const gap = seconds * 1000 * SETTINGS.match.readingTime / BEAT;
  for (const before of [passages[1]!, passageOf({ minute: 9, side: "home", action: "block", line: 2, actor: 9, rival: 2 }, passages[0]!)])
    for (const side of ["home", "away"] as const) expect(BEATS.moment + wayTo({ side, actor: 5 }, before)).toBeLessThanOrEqual(gap);
});

test("the way to the next attack is a duel, a pass, or nothing at all, then the foul", () => {
  const before = passages.find(({ result, carrier }) => result === "kept" && carrier.side === "home")!;
  const { place } = before.carrier;
  expect(wayTo({ side: "home", actor: place }, before)).toBe(0);
  expect(wayTo({ side: "home", actor: place === 9 ? 8 : 9 }, before)).toBe(4);
  const duel = passageAfter(MATCH, 3, before, { side: "away", place: 9 });
  expect(duel).toMatchObject({ result: "lost", rival: { side: "away", place: 9 } });
  expect(wayTo({ side: "away", actor: 9 }, before)).toBe(lengthOf(duel));
  expect(wayTo({ side: "away", actor: 9 }, duel)).toBe(0);
  const foul = { by: 3, line: 1 };
  expect(wayTo({ side: "away", actor: 9, foul }, duel)).toBe(lengthOf({ result: "foul" }));
  expect(wayTo({ side: "away", actor: 9, foul }, foulOf({ side: "away", actor: 9, foul }, duel)!)).toBe(0);
});

test("a shot from far away, a header and a goalkeeper who shoots from home start where they should", () => {
  const moment = { minute: 9, side: "home", action: "goal", line: 1, actor: 9, rival: 0 } as const;
  const keeper = { ...moment, actor: 0, kind: "clearance" } as const;
  for (let step = 1; step < 300; step++) {
    const before = passageAt(MATCH, step);
    const long = passageOf({ ...moment, kind: "long" }, before);
    expect(long).toMatchObject({ far: true, end: 90, rival: { side: "away", place: 0 } });
    expect(long.ball).toBeGreaterThanOrEqual(68);
    expect(passageOf({ ...moment, kind: "header" }, before)).toMatchObject({ header: true, ball: 90 });
    // The ball goes home in one passage, whoever has it.
    const home = passageAfter(MATCH, step + 1, before, { side: "home", place: 0, kind: "clearance" });
    expect(home).toMatchObject({ far: true, end: 14 });
    expect(wayTo(keeper, before)).toBe(lengthOf(home));
    expect(wayTo(keeper, home)).toBe(0);
    expect(passageOf(keeper, home)).toMatchObject({ carrier: { side: "home", place: 0 }, far: true, start: 14, ball: 16, end: 90 });
  }
});

test("whoever stops a goalkeeper far from home shoots at once, at an empty goal", () => {
  const stopped = passageOf({ minute: 9, side: "home", action: "block", line: 1, actor: 0, rival: 4, kind: "close", report: "keeper" }, passages[20]!);
  const empty = passageOf({ minute: 12, side: "away", action: "goal", line: 1, actor: 4, rival: 0, kind: "empty", report: "empty" }, stopped);
  expect(empty).toMatchObject({ carrier: stopped.rival, rival: null, far: true, start: stopped.end, end: 10 });
});
