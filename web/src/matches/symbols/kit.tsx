import type { ReactNode } from "react";
import { Group, INK, Ink, Shape } from "../../character/ink.tsx";
import { PAPER } from "./paper.ts";

/** What comes from the pitch, the stands and the bus. */
export const KIT: Record<string, ReactNode> = {
  "traffic-cone": (
    <>
      <Shape d="M-5-28L5-28L16 18L-16 18Z" fill="#ff7a29" shade="M3-30L20-30L20 20L6 20Z">
        <path d="M-20-14L20-14L20-6L-20-6Z" fill="#fff" />
        <path d="M-20 3L20 3L20 11L-20 11Z" fill="#fff" />
      </Shape>
      <Shape d="M-25 17L25 17L28 27L-28 27Z" fill="#ff7a29" shade="M-30 23L30 23L30 29L-30 29Z" />
    </>
  ),
  whistle: (
    <>
      <Ink strokes={[[-20, -24, -18, -18, -14, -14], [-6, -28, -6, -22, -5, -17], [-30, -12, -24, -10, -20, -7]]} width={4} color={PAPER} />
      <Shape d="M-10-10L30-10L30 1L10 2A17 17 0 1 1-10-10Z" fill="#ffd23f" shade="M-24 10Q0 18 32-4L32 30L-24 30Z" light="M-6-8L26-8L26-5L-6-5Z" />
      <Shape d="M-6 3A8 8 0 1 1-6 19A8 8 0 1 1-6 3Z" fill="#8a5a14" width={4} />
      <circle cx="-4" cy="13" r="3.4" fill={PAPER} />
    </>
  ),
  noodles: (
    <>
      <path d="M-18 2Q-22-16-8-14Q4-12-2 2M-6 2Q-12-22 6-20Q20-18 10 2M6 2Q6-12 16-10Q24-6 18 2" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" />
      <path d="M-18 2Q-22-16-8-14Q4-12-2 2M-6 2Q-12-22 6-20Q20-18 10 2M6 2Q6-12 16-10Q24-6 18 2" fill="none" stroke="#ffe08a" strokeWidth="5" strokeLinecap="round" />
      <Ink strokes={[[28, -30, 18, -14, 10, 0], [34, -24, 24, -10, 15, 2]]} width={4} color="#8c2f1c" />
      <Shape d="M-28 1L28 1Q26 22 10 26L-10 26Q-26 22-28 1Z" fill="#e8413a" shade="M6 0L30 0L30 28L2 28Z">
        <path d="M-30 7L30 7L30 11L-30 11Z" fill={PAPER} />
      </Shape>
    </>
  ),
  megaphone: (
    <Group rotate={-14}>
      <Ink strokes={[[28, -14, 32, -18, 37, -20], [30, 0, 35, 0, 40, 0], [28, 14, 32, 18, 37, 20]]} width={4} color={PAPER} />
      <Shape d="M-14 8L-4 8L-2 26L-12 26Z" fill="#3b3f4a" width={4} />
      <Shape d="M-26-7L-10-9L-10 9L-26 7Z" fill="#3b3f4a" />
      <Shape d="M-12-10L20-22L20 22L-12 10Z" fill="#ff5a4d" shade="M-14 3L24 6L24 26L-14 14Z" />
      <Shape d="M20-23Q27 0 20 23Q13 0 20-23Z" fill={PAPER} width={4} />
    </Group>
  ),
  plaster: (
    <Group rotate={-35}>
      <Shape d="M-22-11L22-11Q31-10 31 0Q31 10 22 11L-22 11Q-31 10-31 0Q-31-10-22-11Z" fill="#f4b98a" shade="M-34 4L34 4L34 14L-34 14Z" />
      <Shape d="M-11-11L11-11L11 11L-11 11Z" fill="#ffe3cc" width={4} />
      {[[-4, -4], [4, -4], [-4, 4], [4, 4], [-20, 0], [20, 0]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="2.2" fill={INK} />)}
    </Group>
  ),
  calculator: (
    <Group scale={0.92}>
      <Shape d="M-19-28L19-28L19 28L-19 28Z" fill="#4c566b" shade="M9-30L22-30L22 30L9 30Z" />
      <Shape d="M-13-22L13-22L13-9L-13-9Z" fill="#c9efb0" width={4} />
      <path d="M1-19L8-19L8-12L1-12Z" fill="none" stroke={INK} strokeWidth="2.6" />
      {[-9, 0, 9].flatMap((x) => [-1, 9, 19].map((y) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="3.2" fill={x === 9 ? "#ff9a3c" : PAPER} stroke={INK} strokeWidth="2" />
      )))}
    </Group>
  ),
  compass: (
    <>
      <Shape d="M-5-30L5-30L5-22L-5-22Z" fill="#d9962a" width={4} />
      <Shape d="M0-24A25 25 0 1 1 0 26A25 25 0 1 1 0-24Z" fill="#f2b53a" shade="M10-26L30-26L30 30L0 30Z" />
      <Shape d="M0-16A17 17 0 1 1 0 18A17 17 0 1 1 0-16Z" fill={PAPER} width={4} />
      <Shape d="M10-11L4 5L-4-3Z" fill="#e3342c" width={3} />
      <Shape d="M-10 13L-4-3L4 5Z" fill="#3f7fd1" width={3} />
    </>
  ),
  glasses: (
    <Group scale={0.86}>
      <Ink strokes={[[-28, -6, -30, -16, -22, -20], [28, -6, 30, -16, 22, -20]]} width={5} />
      <Shape d="M-16-10A13 13 0 1 1-16 16A13 13 0 1 1-16-10Z" fill="#d9f3ff" shade="M-16 4L0 0L0 20L-30 20Z" light="M-24 2L-16-8L-11-8L-22 6Z" lightOpacity={0.9} width={7} />
      <Shape d="M16-10A13 13 0 1 1 16 16A13 13 0 1 1 16-10Z" fill="#d9f3ff" shade="M16 4L32 0L32 20L2 20Z" light="M8 2L16-8L21-8L10 6Z" lightOpacity={0.9} width={7} />
      <path d="M-4 0Q0-5 4 0" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M12 3L18 8L16 13M18 8L24 7" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </Group>
  ),
  magnet: (
    <Group rotate={18}>
      <Ink strokes={[[-16, 24, -18, 28, -17, 33], [-8, 24, -7, 28, -9, 33], [8, 24, 7, 28, 9, 33], [16, 24, 18, 28, 17, 33]]} width={4} color={PAPER} />
      <Shape d="M-24 20L-24-4A24 24 0 0 1 24-4L24 20L9 20L9-3A9 9 0 0 0-9-3L-9 20Z" fill="#e3342c" shade="M10-30L28-30L28 24L16 24L16-4Z" light="M-20-6Q-17-20-5-24L-5-20Q-14-16-16-5Z">
        <path d="M-30 9L30 9L30 24L-30 24Z" fill="#e9edf4" />
      </Shape>
      <path d="M-24 9L-9 9M9 9L24 9" stroke={INK} strokeWidth="3.5" />
    </Group>
  ),
  parachute: (
    <>
      <path d="M-27-6L0 18M-9-6L0 18M9-6L0 18M27-6L0 18" stroke={INK} strokeWidth="2.6" />
      <Shape d="M-29-5Q-26-29 0-29Q26-29 29-5Q23-11 18-5Q9-11 0-5Q-9-11-18-5Q-23-11-29-5Z" fill="#ff5a4d" shade="M10-30L32-30L32 0L16 0Z">
        <path d="M0-30Q-16-22-18 0L0 0ZM0-30Q16-22 18 0L32 0L32-30Z" fill="#ffe14d" />
      </Shape>
      <Shape d="M0 12A8 8 0 1 1 0 28A8 8 0 1 1 0 12Z" fill="#fff" width={4}>
        <path d="M0 16L4 19L2 23L-2 23L-4 19Z" fill={INK} />
      </Shape>
    </>
  ),
  scarf: (
    <>
      <Shape d="M6 2L20-1L25 25L11 28Z" fill="#4fbb60" shade="M16-2L28-2L30 30L20 30Z">
        <path d="M6 9L24 5L25 12L7 16Z" fill={PAPER} />
      </Shape>
      <Shape d="M-16 4L-2 4L-4 28L-20 27Z" fill="#4fbb60" shade="M-8 2L0 2L0 30L-10 30Z">
        <path d="M-20 11L0 11L0 18L-20 18Z" fill={PAPER} />
      </Shape>
      <Shape d="M-26-12Q-24-26 0-26Q24-26 26-12Q26 8 0 10Q-26 8-26-12Z" fill="#4fbb60" shade="M-28-2Q0 6 28-4L28 14L-28 14Z">
        <path d="M-17-28L-8-28L-8 12L-17 12ZM8-28L17-28L17 12L8 12Z" fill={PAPER} />
      </Shape>
      <Shape d="M-14-14Q0-20 14-14Q0-6-14-14Z" fill="#5d1b30" width={4} />
      <Ink strokes={[[-16, 28, -17, 31, -17, 34], [-9, 28, -9, 31, -9, 34], [14, 28, 15, 31, 15, 34], [21, 26, 22, 30, 23, 33]]} width={4} />
    </>
  ),
};
