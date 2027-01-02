/** What to remember of a match, from its moments and its grades. */
import type { Match, Moment } from "../../../server/src/api.ts";
import { otherSide, type Side, type Who } from "./passages.ts";

/** Chances and shots on target belong to who attacks, saves and tackles to who defends. */
export const FIGURES = ["chances", "target", "saves", "tackles"] as const;
export type Figure = (typeof FIGURES)[number];

export interface Recap {
  /** Each scorer once, with the minutes of their goals. */
  scorers: Record<Side, { place: number; minutes: number[] }[]>;
  figures: Record<Figure, [home: number, away: number]>;
  /** The best grade. Between equals, whoever won, then whoever scored the most. */
  best: Who & { grade: number };
}

const SIDES = ["home", "away"] as const;

const isGoal = ({ action }: Moment) => action === "goal";

export function recapOf({ moments, score }: Pick<Match, "moments" | "score">, grades: [number[], number[]]): Recap {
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
  return {
    scorers: { home: scorersOf("home"), away: scorersOf("away") },
    figures: {
      chances: both((side) => count(side, ["goal", "save", "miss", "block", "woodwork"])),
      target: both((side) => count(side, ["goal", "save"])),
      saves: both((side) => count(otherSide(side), ["save"])),
      tackles: both((side) => count(otherSide(side), ["block"])),
    },
    best: best!,
  };
}
