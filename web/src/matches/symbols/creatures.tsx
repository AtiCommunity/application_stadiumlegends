import type { ReactNode } from "react";
import { Group, INK, Ink, Shape } from "../../character/ink.tsx";
import { PAPER } from "./paper.ts";

export const CREATURES: Record<string, ReactNode> = {
  goat: (
    <>
      <Shape d="M-12-16Q-22-32-28-22Q-24-24-18-8Z" fill="#b98a58" width={4} />
      <Shape d="M12-16Q22-32 28-22Q24-24 18-8Z" fill="#b98a58" width={4} />
      <Shape d="M-14-6L-29-2Q-26 8-13 4Z" fill="#f3e6d6" width={4} />
      <Shape d="M14-6L29-2Q26 8 13 4Z" fill="#f3e6d6" width={4} />
      <Shape d="M-7 16L0 32L7 16Z" fill="#d9c6ae" width={4} />
      <Shape d="M-15-14Q0-24 15-14L11 12Q0 24-11 12Z" fill="#fffaf0" shade="M4-24L20-24L16 26L2 26Z" />
      <circle cx="-7" cy="-5" r="3.4" fill={INK} />
      <circle cx="7" cy="-5" r="3.4" fill={INK} />
      <path d="M-5 8L0 11L5 8M0 11L0 15" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M8 13Q18 12 22 20" fill="none" stroke="#3fae4f" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  moth: (
    <>
      <Ink strokes={[[-3, -14, -6, -24, -14, -26], [3, -14, 6, -24, 14, -26]]} width={4} />
      <Shape d="M-3-8Q-26-30-31-10Q-30 4-14 6Q-26 14-18 24Q-8 26-2 10Z" fill="#e8d3a2" shade="M-34 2L0 2L0 30L-34 30Z">
        <circle cx="-18" cy="-9" r="5" fill="#b5713a" />
      </Shape>
      <Shape d="M3-8Q26-30 31-10Q30 4 14 6Q26 14 18 24Q8 26 2 10Z" fill="#e8d3a2" shade="M34 2L0 2L0 30L34 30Z">
        <circle cx="18" cy="-9" r="5" fill="#b5713a" />
      </Shape>
      <Shape d="M0-17Q7-14 6 0Q5 16 0 22Q-5 16-6 0Q-7-14 0-17Z" fill="#a9703f" shade="M1-18L9-18L9 24L1 24Z" width={4} />
    </>
  ),
  octopus: (
    <>
      <path d="M-14 8Q-30 8-28 22M-8 10Q-18 20-12 28M8 10Q18 20 12 28M14 8Q30 8 28 22" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M-14 8Q-30 8-28 22M-8 10Q-18 20-12 28M8 10Q18 20 12 28M14 8Q30 8 28 22" fill="none" stroke="#ff8a3c" strokeWidth="6" strokeLinecap="round" />
      <Shape d="M-18 12Q-26-28 0-28Q26-28 18 12Q0 20-18 12Z" fill="#ff8a3c" shade="M6-30L28-30L28 20L6 20Z" light="M-14-14Q-10-24-2-24L-4-19Q-9-18-11-12Z" />
      <circle cx="-7" cy="-4" r="6" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="7" cy="-4" r="6" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="-5" cy="-3" r="2.4" fill={INK} />
      <circle cx="5" cy="-3" r="2.4" fill={INK} />
    </>
  ),
  hedgehog: (
    <Group scale={0.92}>
      <Shape
        d="M-14 14L-16 2L-24 0L-15-8L-18-17L-7-15L-4-26L4-17L14-24L15-13L26-12L21-2L31 4L22 9L27 17Z"
        fill="#7a4a2a" shade="M-24 4Q4 10 34-4L34 20L-24 20Z"
      />
      <Shape d="M-30 12Q-22 0-8 0Q2 4 4 18L-18 20Q-26 18-30 12Z" fill="#f2cf9f" shade="M-20 14L6 12L6 22L-20 22Z" />
      <circle cx="-29" cy="12" r="4" fill={INK} />
      <circle cx="-15" cy="8" r="3" fill={INK} />
      <Ink strokes={[[-10, 19, -10, 23, -14, 25], [16, 17, 16, 22, 12, 25]]} width={5} />
    </Group>
  ),
  mole: (
    <>
      <Shape d="M-18 22Q-22-26 0-26Q22-26 18 22Z" fill="#5b6078" shade="M6-28L26-28L26 26L6 26Z" light="M-13-8Q-10-20-3-21L-5-16Q-9-14-10-7Z" />
      <circle cx="-7" cy="-9" r="2.6" fill={INK} />
      <circle cx="7" cy="-9" r="2.6" fill={INK} />
      <Shape d="M-6-2Q0-8 6-2Q4 5 0 5Q-4 5-6-2Z" fill="#ff8fa8" width={4} />
      <Shape d="M-20 8Q-10 4-8 12L-10 20L-24 20Z" fill="#ffb7c5" width={4} />
      <Shape d="M20 8Q10 4 8 12L10 20L24 20Z" fill="#ffb7c5" width={4} />
      <Shape d="M-32 26Q-24 14-12 18Q0 12 12 18Q24 14 32 26Z" fill="#4ab36b" shade="M-32 23L32 23L32 28L-32 28Z" />
    </>
  ),
  gnome: (
    <>
      <Shape d="M-16 28Q-20 8 0 6Q20 8 16 28Z" fill="#2f9fd0" shade="M6 4L22 4L22 30L6 30Z" />
      <Shape d="M-11-8L11-8L11 4L-11 4Z" fill="#ffcf9f" width={4} />
      <Shape d="M-14-1Q-8 4 0 2Q8 4 14-1Q14 16 0 24Q-14 16-14-1Z" fill="#fff" shade="M4-2L16-2L16 24L4 24Z" />
      <circle cx="-5" cy="-4" r="2.2" fill={INK} />
      <circle cx="5" cy="-4" r="2.2" fill={INK} />
      <Shape d="M0-5Q5-4 4 1Q0 4-4 1Q-5-4 0-5Z" fill="#ff9a8a" width={3} />
      <Shape d="M-16-8Q-8-20 2-32Q10-18 16-8Q0-13-16-8Z" fill="#e3342c" shade="M4-34L20-34L20-4L6-4Z" />
    </>
  ),
  cactus: (
    <>
      <Shape d="M-10 4L-20 2Q-28 0-26-14Q-22-20-18-14L-18-8L-10-6Z" fill="#43a854" shade="M-28-4L-8-2L-8 6L-28 6Z" />
      <Shape d="M10 0L20-2Q28-4 26-20Q22-26 18-20L18-12L10-10Z" fill="#43a854" shade="M8-6L28-10L28 4L8 4Z" />
      <Shape d="M-10 14L-10-18Q-8-28 0-28Q8-28 10-18L10 14Z" fill="#4fbb60" shade="M3-30L14-30L14 16L3 16Z" />
      <Ink strokes={[[-4, -16, -5, -13, -4, -10], [3, -6, 2, -3, 3, 0], [-5, 2, -6, 5, -5, 8]]} width={4} />
      <Shape d="M-14 10L14 10L10 28L-10 28Z" fill="#d9683a" shade="M4 8L16 8L16 30L4 30Z" />
    </>
  ),
};
