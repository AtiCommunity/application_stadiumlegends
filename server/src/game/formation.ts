import type { Position } from "../look.ts";

/** The position of each place of a side. The site reads it too. */
export const FORMATION: readonly Position[] = [
  "goalkeeper",
  "defender", "defender", "defender", "defender",
  "midfielder", "midfielder", "midfielder",
  "forward", "forward", "forward",
];
