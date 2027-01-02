/** What the scene of a match shows: one passage of play after another. */
import type { Match, Moment } from "../../../server/src/api.ts";
import { createRandom } from "../../../server/src/game/random.ts";

export type Side = "home" | "away";

export interface Who {
  side: Side;
  /** As in the line-up of that side. */
  place: number;
}

export interface Passage {
  /** Who has the ball. */
  carrier: Who;
  /** Who comes to take it. */
  rival: Who | null;
  /** How it ends: handed to a friend, kept or lost in a duel, or as the commentary says. */
  result: "pass" | "kept" | "lost" | "foul" | Moment["action"];
  /** How it is passed: on the ground, over an opponent, to somebody behind, or all the way home to the goalkeeper. */
  pass?: "short" | "high" | "back" | "home";
  /** The ball crosses a good part of the pitch, and leaves the carrier behind: a shot from far away, or a pass that only the other goalkeeper gets. */
  far?: boolean;
  /** Shot with the head. */
  header?: boolean;
  /** The friend who gets the pass. */
  receiver?: Who;
  /** An opponent whom a pass goes past. */
  beaten: Who | null;
  /** How it is shown: two players up close, with a shoulder charge for a tackle, a pass cut off by an opponent, the referee at kick-off, or everybody from a distance for a free kick. */
  shot: "close" | "tackle" | "cut" | "kickOff" | "freeKick";
  /** The whistle blows for a foul. */
  foul: boolean;
  /** Who stands in line in front of a free kick, as in the line-up of the defending side. */
  wall: readonly number[];
  /** Where the carrier gets the ball. Further than where it was after a long one: a clearance, or a through ball. */
  start: number;
  /** Where they take it, from the goal of the home side, 0, to the other one, 100. Always closer to the goal they attack than before. */
  ball: number;
  /** Where it is when the passage ends: a pass takes it further, and whoever won it has already started the other way. */
  end: number;
}

/** In beats: how long passages last, and when the result of a moment is known. */
export const BEATS = { passage: 4, moment: 5, result: 3 } as const;

/** In milliseconds: lively players, who have the ball for about two seconds each. */
export const BEAT = 500;

/** Duels take their time: one has to see who charges, who wins, and where the ball goes. */
const DUEL = 1.3;

/** How many times longer than usual the beats of a passage are. A block fills a moment. */
export const stretchOf = ({ result }: Pick<Passage, "result">): number =>
  (result === "block" ? BEATS.moment / BEATS.passage : ["kept", "lost", "foul"].includes(result) ? DUEL : 1);

/** In beats. */
export const lengthOf = (passage: Pick<Passage, "result">): number => BEATS.passage * stretchOf(passage);

/** How far players take the ball, as a share of the pitch: a carrier in one passage, and whoever wins it in what is left of that passage. */
const RUN = { min: 7, max: 13 };
const BACK = 15;
/** Whoever passes the ball only runs a little, the pass does the rest. */
const CARRY = 5;
const FLIGHT = { back: 1, short: 7, high: 12 };
/** Nobody gets further without a moment of the commentary, and even then, not past the last one. */
const FURTHEST = 78;
const LAST = 88;
/** An attack that waits there still goes on, less and less, up to this. */
const WAITS = 96;
/** The ball is only lost from there on: whoever wins it needs some room ahead for a passage. */
const LOST = 50;
/** Where a shot is taken, and the least for an attack that is stopped or a free kick. */
const SHOT = 90;
const NEAR = 78;
/** From far away: the least for a shot, and for an attack that is stopped. */
const AFAR = { shot: 68, stopped: 62 };
/** Whoever shoots from far away only runs a little. */
const STEP = 2;
/** Where a goalkeeper waits for the ball, and how far from home they still shoot from there. */
const HOME = 14;
const AT_HOME = 20;
/** Where the goalkeeper sends the ball after any shot, even a goal, for their own side: past the middle, as in the original game. */
const CLEARED = 62;

const towards = (side: Side, advance: number) => (side === "home" ? advance : 100 - advance);

export const otherSide = (side: Side): Side => (side === "home" ? "away" : "home");

export const SHOTS: readonly Passage["result"][] = ["goal", "save", "miss", "woodwork"];

/** Seen from in front of the goal: shots and free kicks. */
export const atGoal = ({ shot, result }: Passage): boolean => shot === "freeKick" || SHOTS.includes(result);

const PLAYERS = 11;
type Sides = Pick<Match, "id" | Side>;

/** The goalkeepers stay at home. */
const someone = (random: () => number, side: Side): Who => ({ side, place: 1 + Math.floor(random() * (PLAYERS - 1)) });

/** Where the ball comes down after a shot. */
const cleared = ({ carrier: { side } }: Passage) => towards(otherSide(side), CLEARED);

/** Who has the ball after a passage: a place when it can only be that player, who is still in the scene. */
export function holder({ carrier, rival, receiver, result }: Passage): { side: Side; place?: number } {
  if (result === "lost" || result === "block") return rival!;
  if (result === "kept") return carrier;
  if (receiver) return receiver;
  // The goalkeeper starts again after any shot.
  return { side: result === "pass" || result === "foul" ? carrier.side : otherSide(carrier.side) };
}

/**
 * Nobody knows who has the ball between two moments, so it is made up, without any effect on the match.
 * It goes on from where the passage before left it, and every carrier goes towards the goal they attack.
 * `aim`: the side known to attack next, which wins the ball if needed, and keeps it, or the very player who must have it now, where they shoot from if a pass can bring it there.
 */
export function passageAfter(match: Sides, step: number, before: Passage, aim?: { side: Side; place?: number; kind?: Moment["kind"] }): Passage {
  const random = createRandom(`${match.id} passage ${step}`);
  const has = holder(before);
  const someoneElse = someone(random, has.side);
  const carrier = has.place === undefined ? someoneElse : { side: has.side, place: has.place };
  const { side } = carrier;
  const start = SHOTS.includes(before.result) ? cleared(before) : before.end;
  const from = towards(side, start);
  const room = Math.max(LAST - from, (WAITS - from) / 2);
  const advance = from + Math.min(RUN.min + Math.round(random() * (RUN.max - RUN.min)), room / 2);
  const ball = towards(side, advance);
  const wanted = aim?.place;
  const rival = aim && aim.side !== side && wanted !== undefined ? { side: aim.side, place: wanted } : someone(random, otherSide(side));
  const fate = random();
  const how = random();
  const passage = { carrier, rival, beaten: null, foul: false, shot: "close", wall: [], start, ball, end: ball } as const;
  // A goalkeeper who shoots from home gets the ball there, from a teammate or because the other side kicks it too far.
  if (wanted !== undefined && aim!.kind === "clearance") {
    const kicked = towards(side, from + Math.min(CARRY, room / 2));
    const keeper = { side: aim!.side, place: wanted };
    const home = towards(aim!.side, HOME);
    return aim!.side === side ? { ...passage, result: "pass", pass: "home", far: true, receiver: keeper, rival: null, ball: kicked, end: home }
      : { ...passage, result: "lost", shot: "cut", far: true, rival: keeper, ball: kicked, end: home };
  }
  const loses = aim ? side !== aim.side : (fate < 0.4 && advance >= LOST) || advance + RUN.max > FURTHEST;
  if (loses) return { ...passage, result: "lost", shot: how < 0.4 ? "tackle" : how < 0.7 ? "cut" : "close", end: towards(side, advance - BACK) };
  // Nobody dribbles past two opponents in a row.
  if (wanted === undefined ? fate < 0.6 && before.result !== "kept" : wanted === carrier.place) return { ...passage, result: "kept" };
  const friend = 1 + Math.floor(random() * (PLAYERS - 2));
  const receiver = { side, place: wanted ?? (friend < carrier.place ? friend : friend + 1) };
  const wished = how < 0.25 ? "back" : how < 0.55 ? "high" : "short";
  // Never back twice in a row, unless there is no room left in front of them.
  const pass = (["short", "back"] as const).find((other) => (CARRY + FLIGHT[wished] > room || wished === before.pass && wished === "back") && CARRY + FLIGHT[other] <= room) ?? (CARRY + FLIGHT[wished] <= room ? wished : "back");
  const kicked = from + Math.min(CARRY, room / 2);
  // The attack is known: the ball goes all the way.
  const attack = (aim?.kind === "long" ? AFAR.shot : SHOT) - RUN.max - kicked;
  if (wanted !== undefined && attack > FLIGHT.short) return { ...passage, result: "pass", pass: "high", receiver, rival: null, beaten: rival, ball: towards(side, kicked), end: towards(side, kicked + attack) };
  return {
    ...passage, result: "pass", pass, receiver, rival: null, beaten: pass === "high" ? rival : null,
    ball: towards(side, kicked), end: towards(side, kicked + (pass === "back" ? Math.min(FLIGHT.back, room / 2) : FLIGHT[pass])),
  };
}

/** Who attacks next. */
export type Attack = Pick<Moment, "side" | "actor" | "kind" | "foul">;

/** How long it takes to bring them the ball, in beats: a pass, or a duel against the other side, and the foul before a free kick. */
export function wayTo({ side, actor, foul }: Attack, before: Passage): number {
  if (before.result === "foul") return 0;
  const has = holder(before);
  const way = has.side !== side ? lengthOf({ result: "lost" }) : has.place === actor ? 0 : lengthOf({ result: "pass" });
  return way + (foul ? lengthOf({ result: "foul" }) : 0);
}

/** How long that side needs to take the ball from there to the goal in one go, at the usual pace, in beats. */
export function attackFrom({ side }: Pick<Attack, "side">, before: Passage): number {
  const from = SHOTS.includes(before.result) ? cleared(before) : before.end;
  return Math.max(0, SHOT - towards(side, from)) / ((RUN.min + RUN.max) / 2) * BEATS.passage * DUEL;
}

/** The referee stands in the middle, and nobody dares to move yet. */
function kickOff(match: Sides): Passage {
  const random = createRandom(`${match.id} kick-off`);
  const carrier = someone(random, random() < 0.5 ? "home" : "away");
  // Whoever takes it goes on.
  return { carrier, receiver: carrier, rival: null, result: "pass", beaten: null, foul: false, shot: "kickOff", wall: [], start: 50, ball: 50, end: 50 };
}

/** The passage of this step since the kick-off, the same for everybody who arrives then. */
export function passageAt(match: Sides, step: number): Passage {
  let passage = kickOff(match);
  for (let next = 1; next <= step; next++) passage = passageAfter(match, next, passage);
  return passage;
}

/** Lines of the commentary where nobody charges: a belly, a polite request, a cushion, a shout. */
const STANDING = [2, 3, 9, 10];
/** Two defenders and two midfielders. */
const WALL = [2, 3, 5, 6];

/** Whoever is too far to run there gets a through ball. */
function startOf(side: Side, before: Passage, ball: number): number {
  const from = before.result === "goal" ? cleared(before) : before.end;
  const left = towards(side, ball) - towards(side, from);
  return left >= 0 && left <= RUN.max ? from : towards(side, towards(side, ball) - RUN.min);
}

/** Where a shot is taken, a little further for an attack that had to wait there. */
const shotAt = (from: number) => Math.max(SHOT, Math.min(WAITS, from + STEP / 2));

/** Where an attack ends near the goal, never behind where it was. */
const near = (side: Side, before: Passage, kind: Moment["kind"]) => towards(side, Math.min(shotAt(towards(side, before.end)), Math.max(kind === "long" ? AFAR.stopped : NEAR, towards(side, before.end) + RUN.min)));

/** Where a shot is taken: from wherever they are at an empty goal, which does not wait. */
function shotFrom(side: Side, before: Passage, kind: Moment["kind"]): number {
  const from = towards(side, before.end);
  if (kind === "empty") return Math.min(SHOT, from + STEP);
  if (kind === "clearance") return from >= RUN.min && from <= AT_HOME ? from + STEP : HOME + STEP;
  return kind === "long" ? Math.min(SHOT, Math.max(AFAR.shot, from + STEP)) : shotAt(before.result === "goal" ? 0 : from);
}

/** A moment of the commentary, at last something true, after that passage. */
export function passageOf({ side, action, line, actor, rival, kind, foul }: Moment, before: Passage): Passage {
  const shot = action === "block" ? (STANDING.includes(line) ? "close" : "tackle")
    : foul ? "freeKick" : "close";
  const shoots = shot === "close" && action !== "block";
  // A foul has just been whistled there.
  const ball = shoots ? towards(side, shotFrom(side, before, kind)) : shot === "freeKick" && before.result === "foul" ? before.end : near(side, before, kind);
  const far = shoots && (kind === "long" || kind === "clearance" || kind === "empty");
  return {
    carrier: { side, place: actor },
    // The goalkeeper is still at the other end of the pitch.
    rival: kind === "empty" ? null : { side: otherSide(side), place: rival },
    result: action,
    ...(far && { far }),
    ...(shoots && kind === "header" && { header: true }),
    beaten: null,
    foul: shot === "freeKick",
    shot,
    wall: shot === "freeKick" ? WALL : [],
    start: startOf(side, before, ball),
    ball,
    end: action === "block" ? towards(side, towards(side, ball) - BACK) : far ? towards(side, SHOT) : ball,
  };
}

/** The foul before a free kick, for whoever knows that it is coming. */
export function foulOf({ side, actor, kind, foul }: Attack, before: Passage): Passage | null {
  const ball = near(side, before, kind);
  return foul ? {
    carrier: { side, place: actor }, rival: { side: otherSide(side), place: foul.by }, result: "foul", beaten: null,
    foul: true, shot: "tackle", wall: [], start: startOf(side, before, ball), ball, end: ball,
  } : null;
}
