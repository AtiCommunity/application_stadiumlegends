/** Drawing tools of the comic style: black ink of varying width, flat shadows clipped inside each shape. */
import { createContext, useContext, useId, type ReactNode } from "react";
import { HAIR_COLORS, SKIN_TONES } from "./palette.ts";

export const INK = "#17110f";
const SHADOW = "#2a0f2e";

interface Pen {
  /** Scale of the current group: the ink keeps the same width whatever the size of the shape. */
  scale: number;
  /** Prefix of the character's gradients. */
  prefix: string;
}

const PenContext = createContext<Pen>({ scale: 1, prefix: "" });

// Every colour is a left-to-right or top-to-bottom gradient: light side first.
const CLOTH = {
  shirt: ["#3f8bff", "#1747b0"],
  white: ["#ffffff", "#bcc5d6"],
} as const;

type Paint = "skin" | "nose" | "hair" | keyof typeof CLOTH;

/** Gives its gradients to one character. */
export function Palette({ skin, hairColor, shirt = CLOTH.shirt, children }: {
  skin: number;
  hairColor: number;
  /** Light and dark ends. */
  shirt?: readonly [string, string] | undefined;
  children: ReactNode;
}) {
  const prefix = useId();
  const tone = SKIN_TONES[skin]!;
  const hair = HAIR_COLORS[hairColor]!;
  return (
    <PenContext value={{ scale: 1, prefix }}>
      <defs>
        <linearGradient id={`${prefix}skin`}>
          <stop offset="0" stopColor={tone.light} />
          <stop offset=".55" stopColor={tone.middle} />
          <stop offset="1" stopColor={tone.dark} />
        </linearGradient>
        <radialGradient id={`${prefix}nose`} cx=".36" cy=".34">
          <stop offset="0" stopColor={tone.light} />
          <stop offset=".6" stopColor={tone.nose} />
          <stop offset="1" stopColor={tone.noseDark} />
        </radialGradient>
        <linearGradient id={`${prefix}hair`} x1="0" y1="0" x2=".4" y2="1">
          <stop offset="0" stopColor={hair[0]} />
          <stop offset="1" stopColor={hair[1]} />
        </linearGradient>
        {Object.entries({ ...CLOTH, shirt }).map(([name, [light, dark]]) => (
          <linearGradient key={name} id={`${prefix}${name}`}>
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        ))}
      </defs>
      {children}
    </PenContext>
  );
}

export function usePaint(): (paint: Paint) => string {
  const { prefix } = useContext(PenContext);
  return (paint) => `url(#${prefix}${paint})`;
}

/** Moves and scales what it holds, without changing the width of the ink. */
export function Group({ x = 0, y = 0, scale = 1, rotate = 0, flip = false, children }: {
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
  /** Draws the left side as the mirror of the right one. */
  flip?: boolean;
  children: ReactNode;
}) {
  const pen = useContext(PenContext);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${flip ? -scale : scale} ${scale})`}>
      <PenContext value={{ ...pen, scale: pen.scale * scale }}>{children}</PenContext>
    </g>
  );
}

/** A closed shape: colour, then shadow, light and details clipped inside, then the outline. */
export function Shape({ d, fill, shade, light, lightOpacity = 0.35, width = 5, children }: {
  d: string;
  fill: string;
  shade?: string;
  light?: string;
  lightOpacity?: number;
  width?: number;
  children?: ReactNode;
}) {
  const clip = useId();
  const { scale } = useContext(PenContext);
  const inside = Boolean(shade || light || children);
  return (
    <>
      <path d={d} fill={fill} />
      {inside && (
        <>
          <clipPath id={clip}>
            <path d={d} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            {children}
            {shade && <path d={shade} fill={SHADOW} opacity=".32" />}
            {light && <path d={light} fill="#fff" opacity={lightOpacity} />}
          </g>
        </>
      )}
      <path d={d} fill="none" stroke={INK} strokeWidth={round(width / scale)} strokeLinejoin="round" />
    </>
  );
}

const round = (value: number) => Math.round(value * 100) / 100;

/** A pen stroke, thin at both ends: start, bend, end. */
export type Stroke = readonly [x0: number, y0: number, bendX: number, bendY: number, x1: number, y1: number];

export function Ink({ strokes, width = 4, color = INK }: { strokes: readonly Stroke[]; width?: number; color?: string }) {
  const { scale } = useContext(PenContext);
  const d = strokes.map(([x0, y0, bendX, bendY, x1, y1]) => {
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const sideX = (-(y1 - y0) / length) * (width / scale);
    const sideY = ((x1 - x0) / length) * (width / scale);
    return `M${x0} ${y0}Q${round(bendX + sideX)} ${round(bendY + sideY)} ${x1} ${y1}`
      + `Q${round(bendX - sideX)} ${round(bendY - sideY)} ${x0} ${y0}Z`;
  }).join("");
  return <path d={d} fill={color} />;
}
