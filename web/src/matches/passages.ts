/** What the scene of a match shows: one passage of play after another. */
import type { Match, Moment } from "../../../server/src/api.ts";
import { FORMATION } from "../../../server/src/game/formation.ts";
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
  result: "pass" | "kept" | "lost" | Moment["action"];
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

/** Nobody knows who has the ball between two moments, so it is made up, without any effect on the match. The same step always gives the same player. */
function carrierAt(match: number, step: number): Who {
  const random = createRandom(`${match} carrier ${step}`);
  // The goalkeepers stay at home.
  return { side: random() < 0.5 ? "home" : "away", place: 1 + Math.floor(random() * (FORMATION.length - 1)) };
}

export function passageAt(match: number, step: number): Passage {
  const random = createRandom(`${match} passage ${step}`);
  const carrier = carrierAt(match, step);
  const next = carrierAt(match, step + 1);
  const ball = Math.round(towards(carrier.side, ADVANCE[FORMATION[carrier.place]!] + random() * 14 - 7));
  // Whoever wins the ball is the next to have it.
  if (next.side !== carrier.side) return { carrier, rival: next, result: "lost", ball };
  const rival = { side: otherSide(carrier.side), place: 1 + Math.floor(random() * (FORMATION.length - 1)) };
  return random() < 0.4 ? { carrier, rival, result: "kept", ball } : { carrier, rival: null, result: "pass", ball };
}

/** A moment of the commentary, at last something true. */
export const passageOf = ({ side, action, actor, rival }: Moment): Passage => ({
  carrier: { side, place: actor },
  rival: { side: otherSide(side), place: rival },
  result: action,
  ball: towards(side, action === "block" ? 76 : 90),
});
