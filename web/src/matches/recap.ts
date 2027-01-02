/** What to remember of a match, from its moments and its grades. */
import type { Match, MatchEnd, Moment } from "../../../server/src/api.ts";
import { type Side, type Who } from "./passages.ts";

export const FIGURES = ["possession", "chances", "target", "conversion", "duels"] as const;
export type Figure = (typeof FIGURES)[number];

export interface Recap {
  /** Each scorer once, with the minutes of their goals. */
  scorers: Record<Side, { place: number; minutes: number[] }[]>;
  /** Null for what old matches did not count. */
  figures: Record<Figure, [home: number, away: number] | null>;
  /** Who won the most duels compared to those lost, and who did the contrary. */
  duels: { strongest: Fighter; weakest: Fighter } | null;
  /** The best grade. Between equals, whoever won, then whoever scored the most. */
  best: Who & { grade: number };
}

type Fighter = Who & { won: number; lost: number };

const SIDES = ["home", "away"] as const;

const isGoal = ({ action }: Moment) => action === "goal";

export function recapOf({ moments, score }: Pick<Match, "moments" | "score">, { grades, possession, duels }: Pick<MatchEnd, "grades" | "possession" | "duels">): Recap {
  const count = (side: Side, actions: Moment["action"][]) =>
    moments.filter((moment) => moment.side === side && actions.includes(moment.action)).length;
  const both = (figure: (side: Side) => number): [number, number] => [figure("home"), figure("away")];
  const goalsOf = ({ side, place }: Who) => moments.filter((moment) => isGoal(moment) && moment.side === side && moment.actor === place);
  const scorersOf = (side: Side) =>
    [...new Set(moments.filter((moment) => isGoal(moment) && moment.side === side).map(({ actor }) => actor))]
      .map((place) => ({ place, minutes: goalsOf({ side, place }).map(({ minute }) => minute) }));

  const lead = { home: score[0] - score[1], away: score[1] - score[0] };
  const [best] = SIDES
    .flatMap((side, index) => grades[index]!.map((grade, place) => ({ side, place, grade })))
    .sort((one, other) => other.grade - one.grade || lead[other.side] - lead[one.side] || goalsOf(other).length - goalsOf(one).length);
  const fighters = (duels ?? [])
    .flatMap((team, index) => team.map(([won, lost], place): Fighter => ({ side: SIDES[index]!, place, won, lost })))
    .filter(({ won, lost }) => won + lost > 0)
    .sort((one, other) => (other.won - other.lost) - (one.won - one.lost) || other.won - one.won);
  const chances = both((side) => count(side, ["goal", "save", "miss", "block", "woodwork"]));
  return {
    scorers: { home: scorersOf("home"), away: scorersOf("away") },
    figures: {
      possession,
      chances,
      target: both((side) => count(side, ["goal", "save"])),
      conversion: both((side) => Math.round(100 * count(side, ["goal"]) / Math.max(1, chances[SIDES.indexOf(side)]!))),
      duels: duels && both((side) => fighters.reduce((sum, { side: own, won }) => (own === side ? sum + won : sum), 0)),
    },
    duels: fighters.length > 1 ? { strongest: fighters[0]!, weakest: fighters.at(-1)! } : null,
    best: best!,
  };
}
