import type { ReactNode } from "react";
import { CLUBS } from "../../../server/src/content/clubs.ts";
import { Group, INK, Ink, Shape } from "../character/ink.tsx";

/** Outline and pattern of each shape, in the order of `GameClub.shape`. */
const SHAPES = [
  { d: "M-44-46Q0-58 44-46L44 2Q42 38 0 56Q-42 38-44 2Z", pattern: "M0-60L50-60L50 60L0 60Z" },
  { d: "M0-50A50 50 0 1 1 0 50A50 50 0 1 1 0-50Z", pattern: "M-60 12Q0 34 60 12L60 60L-60 60Z" },
  { d: "M0-56L54 0L0 56L-54 0Z", pattern: "M-60 0L60 0L60 60L-60 60Z" },
  { d: "M-42-50L42-50L42 52L0 34L-42 52Z", pattern: "M-50 30L50-44L50 60L-50 60Z" },
] as const;

const PAPER = "#fff6df";

/** One drawing per club, within about 26 units of the centre. */
const SYMBOLS: Record<string, ReactNode> = {
  armchair: (
    <>
      <Shape d="M-16-22Q0-28 16-22L16 8L-16 8Z" fill="#ffb454" shade="M6-30L20-30L20 10L6 10Z" />
      <Shape d="M-26-4Q-16-10-14 2L-14 6L14 6L14 2Q16-10 26-4L24 18L-24 18Z" fill="#ff9a3c" shade="M10-12L30-12L30 20L10 20Z" />
      <Ink strokes={[[-18, 18, -18, 22, -19, 26], [18, 18, 18, 22, 19, 26]]} width={5} />
    </>
  ),
  offside: (
    <>
      <Ink strokes={[[-14, -28, -12, 0, -10, 30]]} width={5} />
      <Shape d="M-13-26Q2-34 12-24Q20-18 28-24L28 0Q18 8 8 0Q0-6-11 0Z" fill="#f2453d" shade="M8-30L30-30L30 10L8 10Z" light="M-13-26Q0-32 8-26L6-20Q-4-24-13-20Z" />
    </>
  ),
  pigeon: (
    <>
      <Ink strokes={[[-2, 18, -2, 24, -6, 28], [6, 18, 6, 24, 3, 28]]} width={4} />
      <Shape d="M-16-16Q-14-30-2-28Q8-26 8-12Q28-4 30 14Q18 12 12 18Q-14 24-16 2Z" fill="#dfe5ee" shade="M-20 8Q6 14 34 2L34 30L-20 30Z" />
      <Shape d="M-16-20L-28-15L-15-12Z" fill="#ffb02e" width={4} />
      <circle cx="-6" cy="-18" r="3.4" fill={INK} />
      <Ink strokes={[[0, 0, 12, 10, 24, 8]]} />
    </>
  ),
  drizzle: (
    <>
      <Shape d="M-22 4Q-34-4-24-14Q-20-30-4-24Q10-34 18-18Q32-14 24 4Z" fill="#f4f8ff" shade="M-34-6Q0 6 34-8L34 10L-34 10Z" />
      <Ink strokes={[[-14, 10, -16, 16, -19, 22], [0, 10, -2, 18, -5, 28], [14, 10, 12, 16, 9, 22]]} width={6} color="#9fe3ff" />
    </>
  ),
  cheese: (
    <>
      <Shape d="M-28 4L16-22Q26-16 28 0L28 12Q22 14 20 20Q16 30 12 20Q10 14 2 14Q-4 14-6 22Q-10 28-13 20Q-14 14-28 14Z" fill="#ffd84d" shade="M-30 6L30 2L30 34L-30 34Z" />
      <ellipse cx="12" cy="-6" rx="5" ry="4" fill="#d99a1c" stroke={INK} strokeWidth="3" />
      <ellipse cx="-6" cy="4" rx="4" ry="3" fill="#d99a1c" stroke={INK} strokeWidth="3" />
    </>
  ),
  bench: (
    <>
      <Ink strokes={[[-20, 8, -20, 18, -22, 26], [20, 8, 20, 18, 22, 26]]} width={6} />
      <Shape d="M-28-20L28-20L28-10L-28-10Z" fill="#e9a25b" shade="M-28-14L28-14L28-10L-28-10Z" />
      <Shape d="M-30 0L30 0L30 10L-30 10Z" fill="#e9a25b" shade="M-30 6L30 6L30 10L-30 10Z" />
      <Ink strokes={[[-20, -10, -20, -4, -20, 0], [20, -10, 20, -4, 20, 0]]} width={6} />
    </>
  ),
  "odd-socks": (
    <>
      <Shape d="M-26-26L-8-26L-8 4Q-6 18-20 20L-30 20Q-34 10-24 6Z" fill="#ff6b8a" shade="M-16-28L-6-28L-4 22L-20 22Z">
        <path d="M-34-16L0-16L0-8L-34-8Z" fill={PAPER} />
      </Shape>
      <Shape d="M8-26L26-26L24 6Q34 10 30 20L20 20Q6 18 8 4Z" fill="#8be04a" shade="M18-28L36-28L36 22L18 22Z">
        <circle cx="16" cy="-14" r="4" fill={PAPER} />
        <circle cx="18" cy="4" r="4" fill={PAPER} />
      </Shape>
    </>
  ),
  nap: (
    <>
      <Shape d="M6-28Q-26-22-24 4Q-20 28 8 26Q22 24 26 12Q2 18-4-2Q-8-18 6-28Z" fill="#ffe27a" shade="M-20 10Q4 28 30 10L26 32L-20 32Z" />
      <path d="M8-16L24-16L10 2L26 2" fill="none" stroke={INK} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8-16L24-16L10 2L26 2" fill="none" stroke={PAPER} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
    </>
  ),
  woodwork: (
    <>
      <path d="M-26 24L-26-18L26-18L26 24" fill="none" stroke={INK} strokeWidth="13" strokeLinejoin="round" />
      <path d="M-26 24L-26-18L26-18L26 24" fill="none" stroke={PAPER} strokeWidth="6" strokeLinejoin="round" />
      <Shape d="M8-10A11 11 0 1 1 8 12A11 11 0 1 1 8-10Z" fill="#fff" shade="M12-12L24-12L24 16L4 16Z">
        <path d="M8-4L13 0L11 6L5 6L3 0Z" fill={INK} />
      </Shape>
      <Ink strokes={[[-16, -8, -12, -4, -8, -3], [-16, 4, -12, 4, -8, 4]]} color="#ffe27a" width={5} />
    </>
  ),
  snail: (
    <>
      <Ink strokes={[[-22, -6, -26, -14, -30, -18], [-18, -6, -18, -14, -20, -22]]} width={4} />
      <Shape d="M-28-2Q-24-10-16-4Q-12 8 0 10L28 14Q32 20 24 22L-14 22Q-28 18-28-2Z" fill="#ffe0b0" shade="M-30 14L34 14L34 26L-30 26Z" />
      <Shape d="M8-24A19 19 0 1 1 8 14A19 19 0 1 1 8-24Z" fill="#8a5cd0" shade="M10-26L30-26L30 18L4 18Z" />
      <path d="M8 6Q-4 2 0-8Q8-16 16-8Q18 0 10 0Q6-2 8-5" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  "hot-dog": (
    <Group rotate={-28}>
      <Shape d="M-28-4Q-30-16-16-16L16-16Q30-16 28-4Z" fill="#f3bd6b" light="M-20-14L14-14L12-11L-20-11Z" />
      <Shape d="M-32 0Q-36-10-26-10L26-10Q36-10 32 0Q34 10 24 8L-24 8Q-34 10-32 0Z" fill="#e0563b" shade="M-34 2L34 2L34 12L-34 12Z" />
      <path d="M-24-2Q-18-8-12-2T0-2T12-2T24-2" fill="none" stroke="#ffe14d" strokeWidth="5" strokeLinecap="round" />
      <Shape d="M-28 4L28 4Q30 18 16 18L-16 18Q-30 18-28 4Z" fill="#f3bd6b" shade="M-30 12L30 12L30 20L-30 20Z" />
    </Group>
  ),
  mud: (
    <>
      <Shape d="M-8-26L10-26L10-2Q28 0 28 12L28 16L-10 16Z" fill="#4ab36b" shade="M2-28L14-28L14 0L30 6L30 18L-4 18Z" />
      <Shape d="M-30 16Q-28 6-16 10Q-4 2 6 10Q18 6 22 14Q34 14 30 22Q20 30 0 28Q-26 30-30 16Z" fill="#5a3517" light="M-20 14Q-12 10-6 14L-10 17Z" />
      <circle cx="-20" cy="-4" r="4" fill="#5a3517" stroke={INK} strokeWidth="3" />
      <circle cx="-26" cy="-16" r="3" fill="#5a3517" stroke={INK} strokeWidth="3" />
    </>
  ),
  excuse: (
    <>
      <Shape d="M-28-24Q0-30 28-24Q32-4 26 8L2 10Q-6 20-18 24Q-12 16-14 9L-26 8Q-32-6-28-24Z" fill={PAPER} shade="M-30 0Q0 8 32-4L32 12L-30 30Z" />
      <circle cx="-13" cy="-7" r="4" fill={INK} />
      <circle cx="1" cy="-7" r="4" fill={INK} />
      <circle cx="15" cy="-7" r="4" fill={INK} />
    </>
  ),
  "empty-cabinet": (
    <>
      <Shape d="M-24-26L24-26L24 28L-24 28Z" fill="#c98446" shade="M12-28L28-28L28 30L12 30Z" />
      <Shape d="M-17-19L17-19L17 1L-17 1Z" fill="#cdeeff" light="M-14-19L-4-19L-14-4Z" lightOpacity={0.8} width={4} />
      <Shape d="M-17 7L17 7L17 22L-17 22Z" fill="#cdeeff" width={4} />
      <path d="M17-19Q8-18 6-10M17-10Q10-10 8-16M17-3Q4-4 0-19" fill="none" stroke={INK} strokeWidth="2" />
    </>
  ),
  "rubber-duck": (
    <>
      <Shape d="M-16-2Q-18-26 2-26Q20-24 14-4Q22-2 30-10Q34 20 8 22L-10 22Q-30 18-16-2Z" fill="#ffd93b" shade="M-26 10Q8 18 34 0L34 26L-26 26Z" light="M-8-20Q0-24 6-20L2-16Q-4-18-8-14Z" />
      <Shape d="M-14-16L-28-12Q-24-6-13-8Z" fill="#ff8a2b" width={4} />
      <circle cx="-3" cy="-14" r="3.6" fill={INK} />
      <Ink strokes={[[2, 6, 12, 12, 20, 2]]} />
    </>
  ),
  "flat-tyre": (
    <>
      <Shape d="M-30 21Q-38 14-25 8A27 27 0 1 1 25 8Q38 14 30 21Z" fill="#3b3f4a" shade="M8-28L34-28L34 28L8 28Z" light="M-18-12Q-14-20-4-22L-4-18Q-12-16-15-9Z" />
      <Shape d="M0-14A12 12 0 1 1 0 10A12 12 0 1 1 0-14Z" fill="#e5e9f0" shade="M4-16L16-16L16 14L0 14Z" width={4} />
      <Ink strokes={[[-7, -9, 0, -2, 7, 5], [7, -9, 0, -2, -7, 5]]} width={3} />
      <Ink strokes={[[32, 6, 36, 2, 40, 0], [36, 14, 42, 13, 48, 14]]} color={PAPER} width={5} />
    </>
  ),
};

/** The crest of a club run by the game. Decorative: the name of the club is written next to it. */
export function Crest({ club: id }: { club: string }) {
  if (!Object.hasOwn(CLUBS, id)) return null;
  const { shape, colours } = CLUBS[id]!;
  const { d, pattern } = SHAPES[shape];
  return (
    <svg className="crest" viewBox="-60 -62 120 124" aria-hidden="true">
      <Shape d={d} fill={colours[0]} width={11}>
        <path d={pattern} fill={colours[1]} />
      </Shape>
      <path d={d} fill="none" stroke={PAPER} strokeWidth="3" strokeLinejoin="round" />
      <g data-symbol={id}>
        <Group scale={shape === 2 ? 0.92 : 1.1}>{SYMBOLS[id]}</Group>
      </g>
    </svg>
  );
}
