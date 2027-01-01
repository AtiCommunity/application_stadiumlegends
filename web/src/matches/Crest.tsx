import type { ReactNode } from "react";
import { COLOURS, type CrestDesign } from "../../../server/src/content/clubs.ts";
import { Group, Shape } from "../character/ink.tsx";
import { CREATURES } from "./symbols/creatures.tsx";
import { FIRST } from "./symbols/first.tsx";
import { HOUSEHOLD } from "./symbols/household.tsx";
import { KIT } from "./symbols/kit.tsx";
import { PAPER } from "./symbols/paper.ts";

/** Outline and pattern of each shape, in the order of `CrestDesign.shape`. */
const SHAPES = [
  { d: "M-44-46Q0-58 44-46L44 2Q42 38 0 56Q-42 38-44 2Z", pattern: "M0-60L50-60L50 60L0 60Z" },
  { d: "M0-50A50 50 0 1 1 0 50A50 50 0 1 1 0-50Z", pattern: "M-60 12Q0 34 60 12L60 60L-60 60Z" },
  { d: "M0-56L54 0L0 56L-54 0Z", pattern: "M-60 0L60 0L60 60L-60 60Z" },
  { d: "M-42-50L42-50L42 52L0 34L-42 52Z", pattern: "M-50 30L50-44L50 60L-50 60Z" },
] as const;

const SYMBOLS: Record<string, ReactNode> = { ...FIRST, ...CREATURES, ...KIT, ...HOUSEHOLD };

/** A crest. Decorative: the name of the club is written next to it. */
export function Crest({ design }: { design: CrestDesign | null | undefined }) {
  if (!design) return null;
  const { shape, colours, symbol } = design;
  const { d, pattern } = SHAPES[shape];
  const [field, second] = COLOURS[colours]!;
  return (
    <svg className="crest" viewBox="-60 -62 120 124" aria-hidden="true">
      <Shape d={d} fill={field} width={11}>
        <path d={pattern} fill={second} />
      </Shape>
      <path d={d} fill="none" stroke={PAPER} strokeWidth="3" strokeLinejoin="round" />
      <g data-symbol={symbol}>
        <Group y={shape === 3 ? -4 : 0} scale={shape === 2 ? 0.8 : 1.1}>{SYMBOLS[symbol]}</Group>
      </g>
    </svg>
  );
}
