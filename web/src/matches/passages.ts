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
  /** An opponent whom a pass goes past. */
  beaten: Who | null;
  /** How it is shown: two players up close, with a shoulder charge for a tackle, the referee at kick-off, or everybody from a distance for a free kick. */
  shot: "close" | "tackle" | "kickOff" | "freeKick";
  /** The whistle blows for a foul. */
  foul: boolean;
  /** Who stands in line in front of a free kick, as in the line-up of the defending side. */
  wall: readonly number[];
  /** Where the ball is, from the goal of the home side, 0, to the other one, 100. */
  ball: number;
}

/** In beats: how long passages last, and when the result of a moment is known. */
export const BEATS = { passage: 4, moment: 5, result: 3 } as const;

/** In milliseconds. Two moments are never closer than five beats, see `readingTime` on the server. */
export const beatOf = ({ kickOff, endsAt }: Pick<Match, "kickOff" | "endsAt">): number =>
  Math.min(1000, Math.max(500, (Date.parse(endsAt) - Date.parse(kickOff)) / 24 / BEATS.moment));

const ADVANCE = { goalkeeper: 8, defender: 27, midfielder: 50, forward: 72 } as const;
const towards = (side: Side, advance: number) => (side === "home" ? advance : 100 - advance);

export const otherSide = (side: Side): Side => (side === "home" ? "away" : "home");

const PLAYERS = 11;
type Sides = Pick<Match, "id" | Side>;

/** Nobody knows who has the ball between two moments, so it is made up, without any effect on the match. The same step always gives the same player. */
function carrierAt(match: Sides, step: number): Who {
  const random = createRandom(`${match.id} carrier ${step}`);
  // The goalkeepers stay at home.
  return { side: random() < 0.5 ? "home" : "away", place: 1 + Math.floor(random() * (PLAYERS - 1)) };
}

export function passageAt(match: Sides, step: number): Passage {
  const random = createRandom(`${match.id} passage ${step}`);
  const carrier = carrierAt(match, step);
  const next = carrierAt(match, step + 1);
  // The referee stands in the middle, and nobody dares to move yet.
  if (step === 0) return { carrier: { ...next, place: carrier.place }, rival: null, result: "pass", beaten: null, foul: false, shot: "kickOff", wall: [], ball: 50 };
  const ball = Math.round(towards(carrier.side, ADVANCE[match[carrier.side].players[carrier.place]!.position] + random() * 14 - 7));
  // Whoever wins the ball is the next to have it.
  if (next.side !== carrier.side) return { carrier, rival: next, result: "lost", beaten: null, foul: false, shot: random() < 0.5 ? "tackle" : "close", wall: [], ball };
  const rival = { side: otherSide(carrier.side), place: 1 + Math.floor(random() * (PLAYERS - 1)) };
  if (random() < 0.4) return { carrier, rival, result: "kept", beaten: null, foul: false, shot: "close", wall: [], ball };
  return { carrier, rival: null, result: "pass", beaten: random() < 0.6 ? rival : null, foul: false, shot: "close", wall: [], ball };
}

/** Lines of the commentary where nobody charges: a belly, a polite request, a cushion, a shout. */
const STANDING = [2, 3, 9, 10];
/** Two defenders and two midfielders. */
const WALL = [2, 3, 5, 6];

/** A moment of the commentary, at last something true. */
export function passageOf({ side, action, line, actor, rival, foul }: Moment): Passage {
  const shot = action === "block" ? (STANDING.includes(line) ? "close" : "tackle")
    : foul ? "freeKick" : "close";
  return {
    carrier: { side, place: actor },
    rival: { side: otherSide(side), place: rival },
    result: action,
    beaten: null,
    foul: shot === "freeKick",
    shot,
    wall: shot === "freeKick" ? WALL : [],
    ball: towards(side, { close: 90, tackle: 76, freeKick: 78 }[action === "block" ? "tackle" : shot]),
  };
}

/** The foul before a free kick, for whoever knows that it is coming. */
export function foulOf({ side, actor, foul }: Moment): Passage | null {
  return foul ? {
    carrier: { side, place: actor }, rival: { side: otherSide(side), place: foul.by }, result: "foul", beaten: null,
    foul: true, shot: "tackle", wall: [], ball: towards(side, 76),
  } : null;
}
