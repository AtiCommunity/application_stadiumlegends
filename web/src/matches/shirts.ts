import type { Match } from "../../../server/src/api.ts";
import { COLOURS } from "../../../server/src/content/clubs.ts";
import type { Side } from "./passages.ts";

export type Colours = readonly [string, string];
const WHITE: Colours = ["#ffffff", "#bcc5d6"];
const GREY: Colours = ["#8d97a8", "#657083"];

/** The shirts of both sides. Two clubs in the same colours: the visitors play in white. */
export function shirts({ home, away }: Match): Record<Side, Colours> {
  const [own, other] = [home.club.crest?.colours, away.club.crest?.colours];
  return {
    home: COLOURS[own ?? -1] ?? GREY,
    away: own === other ? WHITE : COLOURS[other ?? -1] ?? WHITE,
  };
}
