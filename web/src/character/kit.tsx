/** The shirt of a club: its cloth, and the pattern on it. */
import type { ReactNode } from "react";
import type { ShirtPattern } from "../../../server/src/content/clubs.ts";

/** Light and dark sides of a cloth. */
export type Colours = readonly [string, string];

export interface Kit {
  cloth: Colours;
  /** The collar and the pattern. */
  trim?: Colours;
  pattern?: ShirtPattern;
  /** That of the player. */
  number?: number;
}

const grid = (columns: number, rows: number, draw: (column: number, row: number) => ReactNode) =>
  Array.from({ length: columns * rows }, (_, index) => draw(index % columns, Math.floor(index / columns)));

/** Over the chest: 64 on each side of 0, from -12 to 152. The shirt hides what goes beyond. */
const PATTERNS: Record<ShirtPattern, ReactNode> = {
  plain: null,
  stripes: <path d="M-58-20H-40V160H-58ZM-10-20H10V160H-10ZM40-20H58V160H40Z" />,
  hoops: <path d="M-80 22H80V44H-80ZM-80 68H80V90H-80ZM-80 114H80V136H-80Z" />,
  sash: <path d="M-66-4L-34-20L74 118V166H52Z" />,
  halves: <path d="M0-20H80V160H0Z" />,
  chequers: <path d={grid(3, 6, (column, row) => `M${-72 + column * 48 + (row % 2) * 24} ${-16 + row * 28}h24v28h-24Z`).join("")} />,
  dots: grid(4, 6, (column, row) => <circle key={`${column} ${row}`} cx={-60 + column * 36 + (row % 2) * 18} cy={10 + row * 26} r="8" />),
  chevron: <path d="M-80 20L0 74L80 20V54L0 108L-80 54Z" />,
};

export const Pattern = ({ pattern = "plain", trim }: Pick<Kit, "pattern" | "trim">) =>
  <g data-pattern={pattern} fill={trim?.[0]}>{PATTERNS[pattern]}</g>;
