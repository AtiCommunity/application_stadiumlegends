/** Small motifs repeated on clothes. */
import type { ReactNode } from "react";
import { INK } from "../ink.tsx";

export type Spot = readonly [x: number, y: number];

export const Scatter = ({ at, children }: { at: readonly Spot[]; children: ReactNode }) =>
  at.map(([x, y]) => <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>{children}</g>);

/** Parallel bands across a shape. */
export const Bands = ({ from, step, count, height, fill, slope = 0 }: { from: number; step: number; count: number; height: number; fill: string; slope?: number }) =>
  Array.from({ length: count }, (_, index) => {
    const y = from + index * step;
    return <path key={y} d={`M-130 ${y + slope}L130 ${y - slope}L130 ${y - slope + height}L-130 ${y + slope + height}Z`} fill={fill} />;
  });

/** Parallel bars down a shape. */
export const Bars = ({ from, step, count, width, fill }: { from: number; step: number; count: number; width: number; fill: string }) =>
  Array.from({ length: count }, (_, index) => <path key={index} d={`M${from + index * step} -30h${width}v330h${-width}Z`} fill={fill} />);

export const Line = ({ d, width = 4, color = INK }: { d: string; width?: number; color?: string }) =>
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;

export const Flower = ({ petals, heart }: { petals: string; heart: string }) => (
  <>
    {[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cy="-7" rx="5" ry="7" fill={petals} transform={`rotate(${angle})`} />)}
    <circle r="4" fill={heart} />
  </>
);

export const Heart = () => <path d="M0 8C-14 -2 -9 -12 0 -5C9 -12 14 -2 0 8Z" fill="#e5304a" />;

export const Star = ({ fill }: { fill: string }) =>
  <path d="M0 -9L2.6 -3.2L9 -2.6L4.2 1.6L5.6 8L0 4.6L-5.6 8L-4.2 1.6L-9 -2.6L-2.6 -3.2Z" fill={fill} />;
