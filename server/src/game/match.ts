import type { Position } from "../look.ts";
import { gradePlayers } from "./grades.ts";
import { createRandom } from "./random.ts";
import { SETTINGS } from "./settings.ts";

/** The positions of a side, in the order of its line-up. */
export const FORMATION: readonly Position[] = [
  "goalkeeper",
  "defender", "defender", "defender", "defender",
  "midfielder", "midfielder", "midfielder",
  "forward", "forward", "forward",
];

/** Eleven players, in the order of `FORMATION`. */
export interface Lineup {
  players: { name: string; position: Position; strength: number }[];
}

export const ACTIONS = ["goal", "save", "miss", "block", "woodwork"] as const;
export type Action = (typeof ACTIONS)[number];

export interface Moment {
  minute: number;
  /** The side that attacks. */
  side: "home" | "away";
  action: Action;
  /** Which line of commentary tells it. */
  line: number;
  /** The player who attacks, as an index in the line-up of `side`. */
  actor: number;
  /** The one who faces them, as an index in the other line-up. */
  rival: number;
}

export interface PlayedMatch {
  moments: Moment[];
  score: [number, number];
  grades: [number[], number[]];
  opening: number;
  halfTime: number;
  final: number;
}

/** The chance that `own` beats `other`, when equals have the chance `even`. */
function duel(own: number, other: number, even: number): number {
  const { weight, maxRatio } = SETTINGS.match;
  // One more point each keeps a side without any strength in the game.
  const ratio = Math.min(maxRatio, Math.max(1 / maxRatio, (own + 1) / (other + 1)));
  const odds = even / (1 - even) * ratio ** weight;
  return odds / (1 + odds);
}

const placesOf = (position: Position) => FORMATION.flatMap((other, index) => (other === position ? [index] : []));
const PLACES = { goalkeeper: placesOf("goalkeeper"), defender: placesOf("defender"), midfielder: placesOf("midfielder"), forward: placesOf("forward") };

/** Plays a whole match. The same line-ups and seed always give the same one. */
export function playMatch(home: Lineup, away: Lineup, seed: string): PlayedMatch {
  const rules = SETTINGS.match;
  const random = createRandom(seed);
  const below = (count: number) => Math.floor(random() * count);
  const pick = <T>(values: readonly T[]): T => values[below(values.length)]!;
  const numbers = (count: number) => Array.from({ length: count }, (_, index) => index);
  /** Takes a value out of a list, so that it is never drawn again. */
  const take = (values: number[]) => values.splice(below(values.length), 1)[0]!;

  const midfield = ({ players }: Lineup) => PLACES.midfielder.reduce((sum, index) => sum + players[index]!.strength, 0) / PLACES.midfielder.length;
  const homeAttacks = duel(midfield(home), midfield(away), 0.5);
  const score: [number, number] = [0, 0];
  const linesLeft = Object.fromEntries(ACTIONS.map((action) => [action, numbers(rules.lines)])) as Record<Action, number[]>;

  function attack(): Omit<Moment, "minute" | "line"> {
    const team = random() < homeAttacks ? 0 : 1;
    const [own, other] = team === 0 ? [home, away] : [away, home];
    const actor = pick(PLACES[random() < rules.forwards ? "forward" : "midfielder"]);
    const attacker = own.players[actor]!.strength;
    const defender = pick(PLACES.defender);
    const goalkeeper = PLACES.goalkeeper[0]!;
    const told = (action: Action, rival: number) => ({ side: team === 0 ? "home" as const : "away" as const, action, actor, rival });

    if (random() < duel(other.players[defender]!.strength, attacker, rules.block)) return told("block", defender);
    const shot = random();
    if (shot < rules.miss) return told("miss", goalkeeper);
    if (shot < rules.miss + rules.woodwork) return told("woodwork", goalkeeper);
    const scores = random() < duel(attacker, other.players[goalkeeper]!.strength, rules.goal);
    return told(scores && score[team] < rules.maxGoals ? "goal" : "save", goalkeeper);
  }

  const minutesLeft = numbers(90).map((index) => index + 1);
  const count = rules.moments.min + below(rules.moments.max - rules.moments.min + 1);
  const minutes = numbers(count).map(() => take(minutesLeft)).toSorted((a, b) => a - b);
  const moments = minutes.map((minute): Moment => {
    let played = attack();
    while (linesLeft[played.action].length === 0) played = attack();
    if (played.action === "goal") score[played.side === "home" ? 0 : 1]++;
    return { minute, ...played, line: take(linesLeft[played.action]) };
  });

  return {
    moments,
    score,
    grades: gradePlayers([home, away], moments, score, random),
    opening: below(rules.breakLines),
    halfTime: below(rules.breakLines),
    final: below(rules.breakLines),
  };
}
