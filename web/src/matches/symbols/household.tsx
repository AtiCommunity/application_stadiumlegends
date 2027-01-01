import type { ReactNode } from "react";
import { Group, INK, Ink, Shape } from "../../character/ink.tsx";
import { PAPER } from "./paper.ts";

/** What somebody brought from home. */
export const HOUSEHOLD: Record<string, ReactNode> = {
  boomerang: (
    <>
      <Shape d="M-28 20Q-26-20 4-28Q20-30 28-22Q28-16 18-14Q-8-8-14 24Q-20 30-28 20Z" fill="#e59a4a" shade="M-20 28Q-16-6 30-18L30-8Q0 0-10 30Z">
        <path d="M-32 6L-8 12L-10 18L-32 12ZM4-32L12-10L18-12L10-34Z" fill="#c43d2b" />
      </Shape>
      <Ink strokes={[[4, 20, 18, 14, 22, 0], [12, 28, 28, 20, 30, 2]]} width={4} color={PAPER} />
    </>
  ),
  iron: (
    <>
      <path d="M-8-4Q-8-20 8-20L14-20Q24-20 24-4" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M-8-4Q-8-20 8-20L14-20Q24-20 24-4" fill="none" stroke="#3b3f4a" strokeWidth="5" strokeLinecap="round" />
      <Shape d="M-30 16Q-22-6 0-6L28-6L28 16Z" fill="#35b6c9" shade="M8-8L30-8L30 18L2 18Z" light="M-18 4Q-10-2 0-2L0 1Q-8 2-14 8Z" />
      <Shape d="M-32 16L30 16L30 23L-32 23Z" fill="#e9edf4" />
      <circle cx="12" cy="5" r="4" fill="#ffd23f" stroke={INK} strokeWidth="3" />
    </>
  ),
  kettle: (
    <Group x={-4} scale={0.86}>
      <path d="M-14-10Q-12-28 2-28Q16-28 16-10" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <Shape d="M16 6Q24 2 24-10L33-12Q34 12 17 18Z" fill="#e3342c" shade="M18 8L36 0L36 20L16 20Z" />
      <Shape d="M-22 24Q-28-10 0-11Q26-10 20 24Z" fill="#ef4a3f" shade="M4-14L28-14L28 28L4 28Z" light="M-17 6Q-16-4-8-6L-9-1Q-13 2-13 8Z" />
      <circle cx="0" cy="-13" r="4.5" fill="#ffd23f" stroke={INK} strokeWidth="3" />
      <Ink strokes={[[30, -16, 26, -21, 31, -26]]} width={5} color={PAPER} />
    </Group>
  ),
  submarine: (
    <Group scale={0.88}>
      <path d="M-2-16L-2-28L8-28" fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <Shape d="M-10-6L-8-18L8-18L10-6Z" fill="#ffb02e" />
      <Shape d="M24 2L32-8L32 18L24 8Z" fill="#ff8a2b" width={4} />
      <Shape d="M-30 5Q-28-9-10-9L14-9Q28-8 28 5Q28 19 14 20L-10 20Q-28 19-30 5Z" fill="#ffd93b" shade="M-32 9Q0 16 32 6L32 24L-32 24Z" />
      {[-16, 0, 16].map((x) => <circle key={x} cx={x} cy="3" r="5" fill="#bfeaff" stroke={INK} strokeWidth="3" />)}
      <circle cx="-26" cy="-16" r="3" fill={PAPER} />
      <circle cx="-20" cy="-24" r="2" fill={PAPER} />
    </Group>
  ),
  bathtub: (
    <>
      <Ink strokes={[[-17, 20, -18, 26, -22, 28], [17, 20, 18, 26, 22, 28]]} width={7} />
      <path d="M20 0L20-18Q20-26 12-25" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <Shape d="M-22 0L-22-10L-12-14L-6-5L-2 0Z" fill="#c4f0ff" width={4} light="M-20-8L-13-11L-14-2L-20-2Z" lightOpacity={0.9} />
      <Shape d="M-6 0L0-14L12-10L12 0Z" fill="#c4f0ff" width={4} light="M0-10L6-9L4-1L-2-1Z" lightOpacity={0.9} />
      <Shape d="M-26 2L26 2Q26 22 12 22L-12 22Q-26 22-26 2Z" fill="#fff" shade="M8 0L30 0L30 26L2 26Z" />
      <Shape d="M-31-2L31-2L31 5L-31 5Z" fill="#eef3fa" />
    </>
  ),
  plunger: (
    <Group rotate={16}>
      <Shape d="M-4-32L4-32L4 2L-4 2Z" fill="#e9b46a" shade="M1-34L6-34L6 4L1 4Z" />
      <Shape d="M-9 4Q-8-2 0-2Q8-2 9 4Q22 8 22 22L-22 22Q-22 8-9 4Z" fill="#e3342c" shade="M4-4L26-4L26 26L8 26Z" light="M-16 16Q-15 9-8 7L-8 10Q-12 12-12 16Z" />
      <Shape d="M-25 21L25 21L25 28L-25 28Z" fill="#b5201c" />
    </Group>
  ),
  ladder: (
    <Group rotate={10}>
      <path d="M-12 28L-9-30M12 28L9-30M-10-20L10-20M-10-8L10-8M-11 4L8 10M-12 16L12 16" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" />
      <path d="M-10-20L10-20M-10-8L10-8M-11 4L8 10M-12 16L12 16" fill="none" stroke="#f3c26b" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M-12 28L-9-30M12 28L9-30" fill="none" stroke="#ffdf9a" strokeWidth="4.5" strokeLinecap="round" />
    </Group>
  ),
  toaster: (
    <>
      <Shape d="M-16-2L-16-20Q-22-30-9-30L-3-30Q3-29-1-20L-1-2Z" fill="#e8ab5c" width={4} light="M-12-24L-5-24L-5-4L-12-4Z" />
      <Shape d="M2-2L2-14Q-3-24 9-24L14-24Q21-23 17-14L17-2Z" fill="#8a4f22" width={4} light="M6-18L13-18L13-4L6-4Z" lightOpacity={0.15} />
      <Shape d="M-27 24L-27 2Q-27-6-18-6L18-6Q27-6 27 2L27 24Z" fill="#dfe5ee" shade="M10-8L30-8L30 26L10 26Z" light="M-22 2L-10-2L-16 20L-22 20Z" lightOpacity={0.8} />
      <Shape d="M-3 6L3 6L3 17L-3 17Z" fill="#e3342c" width={3} />
      <Ink strokes={[[-20, 24, -20, 27, -20, 30], [20, 24, 20, 27, 20, 30]]} width={6} />
    </>
  ),
  kite: (
    <>
      <path d="M-7 10Q-20 14-14 22T-26 30" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <Shape d="M-20 14L-12 18L-14 24Z" fill="#ff6b8a" width={3} />
      <Shape d="M18-30L24-2L-8 11L-10-16Z" fill="#ffd93b" shade="M18-30L24-2L-8 11Z">
        <path d="M18-30L-10-16L6-9Z" fill="#ff7a29" />
        <path d="M24-2L-8 11L6-9Z" fill="#45c1e8" />
      </Shape>
      <path d="M18-30L-8 11M-10-16L24-2" stroke={INK} strokeWidth="2.6" />
    </>
  ),
  wheelbarrow: (
    <>
      <path d="M8 6L32-10M4 12L16 24" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <Shape d="M-10-26A9 9 0 1 1-10-8A9 9 0 1 1-10-26Z" fill="#fff" width={4}>
        <path d="M-10-22L-6-19L-7-14L-13-14L-14-19Z" fill={INK} />
      </Shape>
      <Shape d="M6-24A9 9 0 1 1 6-6A9 9 0 1 1 6-24Z" fill="#fff" width={4}>
        <path d="M6-20L10-17L9-12L3-12L2-17Z" fill={INK} />
      </Shape>
      <Shape d="M-29-10L23-10L12 13L-16 13Z" fill="#e3342c" shade="M-26 2L26 0L26 16L-26 16Z" />
      <Shape d="M-16 10A9 9 0 1 1-16 28A9 9 0 1 1-16 10Z" fill="#3b3f4a" />
      <circle cx="-16" cy="19" r="3" fill={PAPER} />
    </>
  ),
  pancakes: (
    <>
      <Shape d="M-31 20Q0 30 31 20Q24 29 0 29Q-24 29-31 20Z" fill={PAPER} width={4} />
      {[15, 6, -3].map((y) => (
        <Shape key={y} d={`M-24 ${y}Q-24 ${y - 6} 0 ${y - 6}Q24 ${y - 6} 24 ${y}Q24 ${y + 8} 0 ${y + 8}Q-24 ${y + 8}-24 ${y}Z`} fill="#eda94f" shade={`M-26 ${y + 3}L26 ${y + 3}L26 ${y + 10}L-26 ${y + 10}Z`} />
      ))}
      <Shape d="M-19-5Q-12-13 4-12Q20-11 19-4Q18 0 14 0L13 11Q10 15 7 11L7 2Q-2 3-6 1L-7 7Q-10 10-12 6L-13 0Q-19-1-19-5Z" fill="#8f4a1c" width={4} />
      <Shape d="M-7-20L7-22L9-11L-5-9Z" fill="#ffe27a" shade="M-7-13L10-15L10-8L-7-8Z" width={4} />
    </>
  ),
  balloon: (
    <Group y={-2} scale={0.85}>
      <path d="M0 15Q-8 20 0 24T-2 34" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <Shape d="M0 10L6 18L-6 18Z" fill="#c7332e" width={4} />
      <Shape d="M0-31Q22-30 21-9Q18 9 0 12Q-18 9-21-9Q-22-30 0-31Z" fill="#ff4f5e" shade="M-22-2Q6 8 24-16L24 16L-22 16Z" light="M-13-10Q-13-22-3-25L-4-20Q-9-17-9-9Z" lightOpacity={0.7} />
    </Group>
  ),
  anchor: (
    <>
      <path d="M0-12L0 24M-13-6L13-6M-24 6Q-22 24 0 25Q22 24 24 6" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="0" cy="-20" r="8" fill="none" stroke={INK} strokeWidth="12" />
      <path d="M0-12L0 24M-13-6L13-6M-24 6Q-22 24 0 25Q22 24 24 6" fill="none" stroke="#5f8fd6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="0" cy="-20" r="8" fill="none" stroke="#5f8fd6" strokeWidth="5" />
    </>
  ),
  candle: (
    <>
      <path d="M14 20Q30 20 28 10Q24 4 16 12" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <Shape d="M-9-6L9-6L9 20L-9 20Z" fill={PAPER} shade="M3-8L12-8L12 22L3 22Z">
        <path d="M-10-8L10-8L10 0Q6 8 4 1Q0 0-2 8Q-6 10-7 2L-10 0Z" fill="#ffe9a8" />
      </Shape>
      <Ink strokes={[[0, -12, 0, -9, 0, -5]]} width={5} />
      <Shape d="M1-33Q12-20 7-13Q0-7-7-13Q-11-21 1-33Z" fill="#ff9a2c" width={4}>
        <path d="M1-22Q6-15 3-11Q0-8-3-11Q-5-15 1-22Z" fill="#fff08a" />
      </Shape>
      <Shape d="M-22 18L22 18Q20 28 10 28L-10 28Q-20 28-22 18Z" fill="#f2b53a" shade="M4 16L24 16L24 30L0 30Z" />
    </>
  ),
};
