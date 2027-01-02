/** What the scene of a match shows: one passage of play after another. */
import type { Match, Moment } from "../../../server/src/api.ts";
import { createRandom } from "../../../server/src/game/random.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";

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
  /** An opponent whom a pass goes past. */
  beaten: Who | null;
  /** How it is shown: two players up close, with a shoulder charge for a tackle, the referee at kick-off, or everybody from a distance for a free kick. */
  shot: "close" | "tackle" | "kickOff" | "freeKick";
  /** The whistle blows for a foul. */
  foul: boolean;
  /** Who stands in line in front of a free kick, as in the line-up of the defending side. */
  wall: readonly number[];
  /** Where the carrier gets the ball. Further than where it was after a long one: a clearance, or a through ball. */
  start: number;
  /** Where they take it, from the goal of the home side, 0, to the other one, 100. Always closer to the goal they attack than before. */
  ball: number;
  /** Where it is when the passage ends: whoever won it has already started the other way. */
  end: number;
}

/** In beats: how long passages last, and when the result of a moment is known. */
export const BEATS = { passage: 4, moment: 5, result: 3 } as const;

/** In milliseconds: lively players, who have the ball for about four seconds each. What is slow is the way to the goal, see `RUN`. */
export const BEAT = 1000;

/** Duels take their time: one has to see who charges, who wins, and where the ball goes. */
const DUEL = 1.3;

/** How many times longer than usual the beats of a passage are. A block fills a moment. */
export const stretchOf = ({ result }: Pick<Passage, "result">): number =>
  (result === "block" ? BEATS.moment / BEATS.passage : ["kept", "lost", "foul"].includes(result) ? DUEL : 1);

/** How much faster the scenes of a live match go when it is too short for that pace. Two moments are never closer than five beats, see `readingTime` on the server. */
export const liveRate = ({ kickOff, endsAt }: Pick<Match, "kickOff" | "endsAt">): number =>
  Math.max(1, BEAT / ((Date.parse(endsAt) - Date.parse(kickOff)) * SETTINGS.match.readingTime / BEATS.moment));

/** How far players take the ball, as a share of the pitch: a carrier in one passage, and whoever wins it in what is left of that passage. Little: it takes many of them to cross the pitch. */
const RUN = { min: 4, max: 7 };
const BACK = 6;
/** Nobody gets further without a moment of the commentary, and even then, not past the last one. */
const FURTHEST = 78;
const LAST = 88;
/** The ball is only lost from there on: whoever wins it needs some room ahead for a passage. */
const LOST = 50;
/** Where a shot is taken, and the least for an attack that is stopped or a free kick. */
const SHOT = 90;
const NEAR = 78;
/** Where the clearance of a goalkeeper lands, for their own side. */
const CLEARED = 35;

const towards = (side: Side, advance: number) => (side === "home" ? advance : 100 - advance);

export const otherSide = (side: Side): Side => (side === "home" ? "away" : "home");

const SHOTS: readonly Passage["result"][] = ["goal", "save", "miss", "woodwork"];

/** Seen from in front of the goal: shots and free kicks. */
export const atGoal = ({ shot, result }: Passage): boolean => shot === "freeKick" || SHOTS.includes(result);

const PLAYERS = 11;
type Sides = Pick<Match, "id" | Side>;

/** The goalkeepers stay at home. */
const someone = (random: () => number, side: Side): Who => ({ side, place: 1 + Math.floor(random() * (PLAYERS - 1)) });

/** Who has the ball after a passage: a place when it can only be that player. */
function holder({ carrier, rival, result }: Passage): { side: Side; place?: number } {
  if (result === "lost" || result === "block") return rival!;
  // A goal is followed by a kick-off, and the goalkeeper starts again after any other shot.
  return { side: result === "pass" || result === "kept" || result === "foul" ? carrier.side : otherSide(carrier.side) };
}

/**
 * Nobody knows who has the ball between two moments, so it is made up, without any effect on the match.
 * It goes on from where the passage before left it, and every carrier goes towards the goal they attack.
 * `aim`: the side known to attack next, which wins the ball if needed, and keeps it.
 */
export function passageAfter(match: Sides, step: number, before: Passage, aim?: Side): Passage {
  const random = createRandom(`${match.id} passage ${step}`);
  const has = holder(before);
  const someoneElse = someone(random, has.side);
  const carrier = has.place === undefined ? someoneElse : { side: has.side, place: has.place };
  const { side } = carrier;
  // After a goal, from the middle. After any other shot, from wherever the goalkeeper sends it.
  const start = before.result === "goal" ? 50 : SHOTS.includes(before.result) ? towards(side, CLEARED) : before.end;
  const from = towards(side, start);
  const advance = from + Math.min(RUN.min + Math.round(random() * (RUN.max - RUN.min)), (LAST - from) / 2);
  const ball = towards(side, advance);
  const rival = someone(random, otherSide(side));
  const fate = random();
  const passage = { carrier, rival, beaten: null, foul: false, shot: "close", wall: [], start, ball, end: ball } as const;
  if (aim ? side !== aim : (fate < 0.5 && advance >= LOST) || advance + RUN.max > FURTHEST) return { ...passage, result: "lost", shot: random() < 0.5 ? "tackle" : "close", end: towards(side, advance - BACK) };
  if (fate < 0.7) return { ...passage, result: "kept" };
  return { ...passage, result: "pass", rival: null, beaten: random() < 0.6 ? rival : null };
}

/** The referee stands in the middle, and nobody dares to move yet. */
function kickOff(match: Sides): Passage {
  const random = createRandom(`${match.id} kick-off`);
  return { carrier: someone(random, random() < 0.5 ? "home" : "away"), rival: null, result: "pass", beaten: null, foul: false, shot: "kickOff", wall: [], start: 50, ball: 50, end: 50 };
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
  const from = before.result === "goal" ? 50 : before.end;
  const left = towards(side, ball) - towards(side, from);
  return left >= 0 && left <= RUN.max ? from : towards(side, towards(side, ball) - RUN.min);
}

/** Where an attack ends near the goal, never behind where it was. */
const near = (side: Side, before: Passage) => towards(side, Math.max(NEAR, towards(side, before.end) + RUN.min));

/** A moment of the commentary, at last something true, after that passage. */
export function passageOf({ side, action, line, actor, rival, foul }: Moment, before: Passage): Passage {
  const shot = action === "block" ? (STANDING.includes(line) ? "close" : "tackle")
    : foul ? "freeKick" : "close";
  // A foul has just been whistled there.
  const ball = action === "block" ? near(side, before) : shot === "close" ? towards(side, SHOT) : before.result === "foul" ? before.end : near(side, before);
  return {
    carrier: { side, place: actor },
    rival: { side: otherSide(side), place: rival },
    result: action,
    beaten: null,
    foul: shot === "freeKick",
    shot,
    wall: shot === "freeKick" ? WALL : [],
    start: startOf(side, before, ball),
    ball,
    end: action === "block" ? towards(side, towards(side, ball) - BACK) : ball,
  };
}

/** The foul before a free kick, for whoever knows that it is coming. */
export function foulOf({ side, actor, foul }: Moment, before: Passage): Passage | null {
  const ball = near(side, before);
  return foul ? {
    carrier: { side, place: actor }, rival: { side: otherSide(side), place: foul.by }, result: "foul", beaten: null,
    foul: true, shot: "tackle", wall: [], start: startOf(side, before, ball), ball, end: ball,
  } : null;
}
