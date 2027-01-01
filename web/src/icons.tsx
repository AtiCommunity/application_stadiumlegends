/** The small drawings around every screen. All decorative: the link or the label says what they are. */
import type { ReactNode } from "react";
import { Group, INK, Ink, Shape } from "./character/ink.tsx";
import { KIT } from "./matches/symbols/kit.tsx";

const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="-32 -32 64 64" aria-hidden="true">{children}</svg>;

export const CoinIcon = () => (
  <Icon>
    <Shape d="M0-26A26 26 0 1 1 0 26A26 26 0 1 1 0-26Z" fill="#ffcf33" shade="M8-30L30-30L30 30L-6 30Q20 10 8-30Z" />
    <path d="M0-15L4.4-5L15-4.6L6.8 2.2L9.6 12.6L0 6.6L-9.6 12.6L-6.8 2.2L-15-4.6L-4.4-5Z" fill="#fff6c9" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
  </Icon>
);

export const StarIcon = () => (
  <Icon><Shape d="M0-29L8.5-10L29-8L13.5 5.5L18 26L0 15.5L-18 26L-13.5 5.5L-29-8L-8.5-10Z" fill="#ff9d1f" light="M-20-10L0-28L4-10L-10 4Z" /></Icon>
);

export const WrenchIcon = () => (
  <Icon>
    <Group rotate={45}>
      <Shape d="M-6-4L-6 24Q0 31 6 24L6-4Q16-10 13-22Q11-27 7-28L7-16L-7-16L-7-28Q-11-27-13-22Q-16-10-6-4Z" fill="#dfe5ee" shade="M1-30L20-30L20 32L1 32Z" />
    </Group>
  </Icon>
);

/** A shirt on its hanger. */
export const ShopIcon = () => (
  <Icon>
    <path d="M0-14Q0-20 4-21Q7-25 3-28Q-2-30-4-25" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <Shape d="M-9-15Q0-8 9-15L27-4L20 9L14 5L14 27L-14 27L-14 5L-20 9L-27-4Z" fill="#ff5a4d" shade="M6-16L30-16L30 30L4 30Z">
      <path d="M-8-18L-2-18L-2 30L-8 30ZM5-18L11-18L11 30L5 30Z" fill="#fff" />
    </Shape>
  </Icon>
);

const Ball = () => (
  <Shape d="M0-14A14 14 0 1 1 0 14A14 14 0 1 1 0-14Z" fill="#fff" shade="M4-16L18-16L18 16L-4 16Q10 6 4-16Z">
    <path d="M0-6L6-1.5L3.6 5.5L-3.6 5.5L-6-1.5ZM-3-15L3-15L0-10ZM14-5L14 3L10-1ZM-14-5L-14 3L-10-1ZM6 14L12 9L7 9ZM-6 14L-12 9L-7 9Z" fill={INK} />
  </Shape>
);

export const BallIcon = () => <Icon><Group scale={1.6}><Ball /></Group></Icon>;

export const TrainingIcon = () => (
  <Icon>
    <Group x={8} y={-4} scale={0.95}>{KIT["traffic-cone"]}</Group>
    <Group x={-13} y={13}><Ball /></Group>
  </Icon>
);

/** A briefcase that lost a sock. */
export const JobsIcon = () => (
  <Icon>
    <path d="M-9-13L-9-20Q-9-24-5-24L5-24Q9-24 9-20L9-13" fill="none" stroke={INK} strokeWidth="5" />
    <Shape d="M10 16L20 16L20 24Q26 27 24 30L10 30Z" fill="#8fd14f" width={4} />
    <Shape d="M-27-13L27-13L27 20L-27 20Z" fill="#b8703a" shade="M12-16L30-16L30 24L-30 24L-30 13Q12 16 12-16Z" />
    <Ink strokes={[[-26, 0, 0, 7, 26, 0]]} width={4} />
    <Shape d="M-5-1L5-1L5 8L-5 8Z" fill="#ffcf33" width={4} />
  </Icon>
);
