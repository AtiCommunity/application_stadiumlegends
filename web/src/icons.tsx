/** The small drawings around every screen. All decorative: the link or the label says what they are. */
import type { ReactNode } from "react";
import type { Slot } from "../../server/src/game/gear.ts";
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

/** Something is being tried. */
export const FlaskIcon = () => (
  <Icon>
    <Shape d="M-8-28H8V-22H6V-8L23 20Q26 28 18 28H-18Q-26 28-23 20L-6-8V-22H-8Z" fill="#dfe5ee" shade="M6-30H28V32H10Z" />
    <path d="M-12 8H12L19 20Q21 24 17 24H-17Q-21 24-19 20Z" fill="#7be04b" />
  </Icon>
);

/** What the test mode does to the player and to the club. */
export const SunIcon = () => (
  <Icon>
    <path d="M0-30V-22M0 22V30M-30 0H-22M22 0H30M-21-21L-16-16M16 16L21 21M21-21L16-16M-16 16L-21 21" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    <path d="M0-30V-22M0 22V30M-30 0H-22M22 0H30M-21-21L-16-16M16 16L21 21M21-21L16-16M-16 16L-21 21" stroke="#ffcf33" strokeWidth="3.5" strokeLinecap="round" />
    <Shape d="M0-15A15 15 0 1 1 0 15A15 15 0 1 1 0-15Z" fill="#ffcf33" shade="M5-18H18V18H-6Q12 6 5-18Z" />
  </Icon>
);

export const BoltIcon = () => <Icon><Shape d="M6-30L-19 5H-3L-8 30L19-8H3Z" fill="#ffcf33" shade="M8-10H24L-8 34L0 6Z" /></Icon>;

/** A battery with nothing left in it. */
export const EmptyIcon = () => (
  <Icon>
    <Shape d="M-28-14H21V14H-28Z" fill="#dfe5ee" shade="M-30 4H24V18H-30Z" />
    <Shape d="M21-6H28V6H21Z" fill="#dfe5ee" width={4} />
    <path d="M-21-7H-15V7H-21Z" fill="#ff5a4d" />
  </Icon>
);

export const GiftIcon = () => (
  <Icon>
    <path d="M0-14Q-18-32-17-18Q-15-12 0-14Q18-32 17-18Q15-12 0-14Z" fill="#ffcf33" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <Shape d="M-23-2H23V27H-23Z" fill="#ff5a4d" shade="M8-4H26V30H2Z"><path d="M-5-4H5V30H-5Z" fill="#ffcf33" /></Shape>
    <Shape d="M-27-13H27V0H-27Z" fill="#ff5a4d" width={4}><path d="M-5-15H5V2H-5Z" fill="#ffcf33" /></Shape>
  </Icon>
);

export const MegaphoneIcon = () => <Icon>{KIT["megaphone"]}</Icon>;

export const PitchIcon = () => (
  <Icon>
    <Shape d="M-29-20H29V20H-29Z" fill="#3f9a28" shade="M-10-22H10V22H-10Z" />
    <path d="M0-19V19M-28-9H-19V9H-28M28-9H19V9H28M0-7A7 7 0 1 1 0 7A7 7 0 1 1 0-7Z" fill="none" stroke="#fff" strokeWidth="3" />
  </Icon>
);

/** A day of matches. */
export const RoundIcon = () => (
  <Icon>
    <Shape d="M-25-21H25V27H-25Z" fill="#fff" />
    <Shape d="M-25-21H25V-8H-25Z" fill="#ff5a4d" width={4} />
    <path d="M-13-28V-17M13-28V-17" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <Group y={10} scale={0.85}><Ball /></Group>
  </Icon>
);

export const StadiumIcon = () => (
  <Icon>
    <path d="M-20-10V-28M20-10V-28" stroke={INK} strokeWidth="4" />
    <path d="M-20-28L-9-24L-20-20ZM20-28L9-24L20-20Z" fill="#ffcf33" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <Shape d="M-29-10Q0 0 29-10L24 22Q0 30-24 22Z" fill="#9fb4cc" shade="M8-10L32-14V28H2Z" />
    <path d="M-15 3Q0 8 15 3L13 15Q0 19-13 15Z" fill="#3f9a28" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
  </Icon>
);

/** From the start. */
export const AgainIcon = () => (
  <Icon>
    <path d="M-17-9A19 19 0 1 1-18 9" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" />
    <path d="M-17-9A19 19 0 1 1-18 9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    <Shape d="M-28-23L-25 1L-4-9Z" fill="#fff" width={4} />
  </Icon>
);

/** To the screen before. */
export const BackIcon = () => (
  <Icon>
    <Shape d="M-28 0L-2-25V-11H26V11H-2V25Z" fill="#ffcf33" shade="M-28 4H30V30H-28Z" />
  </Icon>
);

export const WrenchIcon = () => (
  <Icon>
    <Group rotate={45} scale={1.15}>
      <Shape d="M-6-4L-6 24Q0 31 6 24L6-4Q16-10 13-22Q11-27 7-28L7-16L-7-16L-7-28Q-11-27-13-22Q-16-10-6-4Z" fill="#dfe5ee" shade="M1-30L20-30L20 32L1 32Z" />
    </Group>
  </Icon>
);

/** Left to chance. */
export const DiceIcon = () => (
  <Icon>
    <Group rotate={-12}>
      <Shape d="M-16-24H16Q24-24 24-16V16Q24 24 16 24H-16Q-24 24-24 16V-16Q-24-24-16-24Z" fill="#fff" shade="M12-26H28V28H-18Q12 20 12-26Z" />
      <path d="M-12-12h.01M12-12h.01M0 0h.01M-12 12h.01M12 12h.01" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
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

/** 28 wide, around 0,0. */
export const Ball = () => (
  <Shape d="M0-14A14 14 0 1 1 0 14A14 14 0 1 1 0-14Z" fill="#fff" shade="M4-16L18-16L18 16L-4 16Q10 6 4-16Z">
    <path d="M0-6L6-1.5L3.6 5.5L-3.6 5.5L-6-1.5ZM-3-15L3-15L0-10ZM14-5L14 3L10-1ZM-14-5L-14 3L-10-1ZM6 14L12 9L7 9ZM-6 14L-12 9L-7 9Z" fill={INK} />
  </Shape>
);

/** What players write to each other. */
export const LetterIcon = () => (
  <Icon>
    <Shape d="M-29-19H29V21H-29Z" fill="#fff6dc" width={5} />
    <path d="M-28-18L0 5L28-18" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
  </Icon>
);

/** Looks for a name. */
export const LensIcon = () => (
  <Icon>
    <path d="M8 8L26 26" stroke={INK} strokeWidth="13" strokeLinecap="round" />
    <path d="M8 8L26 26" stroke="#c9803f" strokeWidth="6" strokeLinecap="round" />
    <circle cx="-6" cy="-6" r="18" fill="#cfeaff" stroke={INK} strokeWidth="5" />
    <path d="M-16-8Q-14-16-6-17" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </Icon>
);

/** A cup, its straw, and a few chips. */
export const SnacksIcon = () => (
  <Icon>
    <path d="M-2-18L4-30L13-28" fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M-2-18L4-30L13-28" fill="none" stroke="#ff5a4d" strokeWidth="2.5" />
    <Shape d="M-24-12H10L6 28H-20Z" fill="#fff" shade="M-2-14H14V30H-6Z">
      <path d="M-26 0H12L10 14H-24Z" fill="#ff5a4d" />
    </Shape>
    <Shape d="M-27-19H13V-11H-27Z" fill="#dfe5ee" width={4} />
    <Shape d="M9 2L14-6L18 2L23-8L27 2V28H11Z" fill="#ffcf33" width={4} />
    <Shape d="M8 10H29L26 29H11Z" fill="#3f9a28" width={4} />
  </Icon>
);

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

/** A first aid kit that has seen worse. */
export const PhysioIcon = () => (
  <Icon>
    <path d="M-10-14V-19Q-10-24-5-24H5Q10-24 10-19V-14" fill="none" stroke={INK} strokeWidth="5" />
    <Shape d="M-27-14H27V21H-27Z" fill="#fff" shade="M14-18H32V26H-30V15Q14 17 14-18Z" />
    <Shape d="M-5-9H5V-2H12V8H5V15H-5V8H-12V-2H-5Z" fill="#ff5a4d" width={4} />
    <Group x={20} y={-13} rotate={38} scale={0.8}><Shape d="M-13-5H13Q17 0 13 5H-13Q-17 0-13-5Z" fill="#f0c08a" width={3.5}><path d="M-5-6H5V6H-5Z" fill="#fff6dc" /></Shape></Group>
  </Icon>
);

/** A cup with a bite taken out of it. */
export const CupIcon = () => (
  <Icon>
    <path d="M-15-18H-26Q-27-2-12 1M15-18H26Q27-2 12 1" fill="none" stroke={INK} strokeWidth="9" />
    <path d="M-15-18H-26Q-27-2-12 1M15-18H26Q27-2 12 1" fill="none" stroke="#ffcf33" strokeWidth="3.5" />
    <Shape d="M-17-27H2Q3-21 8-22Q9-17 17-19Q17 6 4 9V17H13V28H-13V17H-4V9Q-17 6-17-27Z" fill="#ffcf33" shade="M6-30H22V32H2Q10 0 6-30Z" />
    <path d="M-10-20V-9" stroke="#fff6c9" strokeWidth="4" strokeLinecap="round" />
  </Icon>
);

/** The locker. */
export const LockerIcon = () => (
  <Icon>
    <Shape d="M-20-29H20V25H-20Z" fill="#9fb4cc" shade="M8-32H24V30H8Z" />
    <path d="M0-29V25M-14-20H-6M-14-14H-6M6-20H14M6-14H14M-5 0V7M5 0V7M-16 25V30M16 25V30" stroke={INK} strokeWidth="3.5" />
  </Icon>
);

export const PencilIcon = () => (
  <Icon>
    <Group rotate={45}>
      <Shape d="M-8-28H8V14L0 30L-8 14Z" fill="#ffd23f" shade="M2-32H12V32H2Z" />
      <path d="M-8-16H8M-8 14H8" stroke={INK} strokeWidth="3.5" />
    </Group>
  </Icon>
);

/** The silhouette of an empty slot. */
const empty = (d: string) => <Icon><path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 4" strokeLinejoin="round" /></Icon>;

export const SLOT_ICONS: Record<Slot, ReactNode> = {
  head: empty("M-22 10Q-22-20 0-20Q22-20 22 10ZM-28 10H28V17H-28Z"),
  shirt: empty("M-9-20Q0-13 9-20L27-9L20 4L14 0V24H-14V0L-20 4L-27-9Z"),
  shorts: empty("M-20-16H20L24 18H5L0-2L-5 18H-24Z"),
  socks: empty("M-20-22H-5V8L4 14Q6 24-4 24H-20ZM8-22H22V10H12"),
  boots: empty("M-22-16H-4V2L20 8Q26 20 20 20H-22Z"),
  gloves: empty("M-14 24V-6Q-14-12-9-10V-20Q-4-25 0-20Q5-25 9-18V-2L17-8Q23-6 18 2L8 24Z"),
  accessory: empty("M0-22L6-7L22-6L10 4L14 20L0 11L-14 20L-10 4L-22-6L-6-7Z"),
};
