/** What a match leaves in the record of a player. */
import type { CareerRecord } from "../api.ts";
import type { Position } from "../look.ts";
import type { Way } from "./actions.ts";
import type { PlayedMatch } from "./match.ts";

export const FIGURES = ["won", "drawn", "lost", "goals", "shots", "saves", "blocks", "cleanSheets", "duelsWon", "passes", "dribbles"] as const satisfies (keyof CareerRecord)[];

export const NO_RECORD = Object.fromEntries(FIGURES.map((figure) => [figure, 0])) as unknown as CareerRecord;

export const addRecords = (one: CareerRecord, other: CareerRecord): CareerRecord =>
  Object.fromEntries(FIGURES.map((figure) => [figure, one[figure] + other[figure]])) as unknown as CareerRecord;

/** `place`: in the line-up of `side`, where they played as `position`. */
export function recordOf({ score, moments, duels }: Pick<PlayedMatch, "score" | "moments" | "duels">, side: "home" | "away", place: number, position: Position): CareerRecord {
  const [own, other] = side === "home" ? score : [score[1], score[0]];
  const attacks = moments.filter((moment) => moment.side === side && moment.actor === place);
  const passed = (way: Way) => attacks.filter((moment) => moment.way === way && moment.action !== "block").length;
  const faced = (action: "save" | "block") => moments.filter((moment) => moment.side !== side && moment.rival === place && moment.action === action).length;
  return {
    won: Number(own > other),
    drawn: Number(own === other),
    lost: Number(own < other),
    goals: attacks.filter(({ action }) => action === "goal").length,
    shots: attacks.filter(({ action }) => action !== "block").length,
    saves: faced("save"),
    blocks: faced("block"),
    cleanSheets: Number(other === 0 && (position === "goalkeeper" || position === "defender")),
    duelsWon: duels?.[side === "home" ? 0 : 1][place]?.[0] ?? 0,
    passes: passed("pass"),
    dribbles: passed("dribble"),
  };
}
