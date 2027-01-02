/** Things that several scenes need. Each one is drawn around 0,0, or stands on it. */
import { INK, Shape } from "../character/ink.tsx";
import type { Tier } from "../tiers.ts";
import { Moving } from "./Act.tsx";

/** A table, from the planks up. */
export const TOPS = ["#a5794a", "#d9a05c", "#eef2f6", "#5a6ba8"] as const;
export const LEGS = ["#6e4520", "#8a5a30", "#8b98b5", "#39456e"] as const;

/** In front of the right hand of the screen: its top is at 400, from 262 to 446. */
export const Table = ({ tier, cloth = TOPS[tier] }: { tier: Tier; cloth?: string | undefined }) => (
  <>
    <Shape d="M276 408H294V508H276ZM414 408H432V508H414Z" fill={LEGS[tier]!} width={4} />
    <Shape d="M262 398H446V420H262Z" fill={cloth!} shade="M262 411H446V424H262Z" width={4} />
  </>
);

export const Puff = ({ color = "#fff" }: { color?: string }) => (
  <Shape d="M-20 8Q-32-6-16-12Q-10-28 6-18Q24-22 22-4Q32 10 14 14Q0 22-20 8Z" fill={color} width={3} />
);

/** Three puffs, one after the other. */
export const Steam = ({ x, y, color }: { x: number; y: number; color?: string }) => (
  <>
    <Moving x={x - 24} y={y} motion="do-rise"><Puff color={color} /></Moving>
    <Moving x={x + 26} y={y - 16} motion="do-rise later"><Puff color={color} /></Moving>
    <Moving x={x} y={y - 34} motion="do-rise last"><Puff color={color} /></Moving>
  </>
);

export const Note = ({ color }: { color: string }) => (
  <Shape d="M-6 14A10 8 0 1 1-12 8V-26L18-32V6A10 8 0 1 1 11 0V-20L-5-17V10Z" fill={color} width={3} />
);

/** A bubble that points to the lower left. */
export const Bubble = () => (
  <Shape d="M-60-40Q-60-62-38-62H38Q60-62 60-40V-4Q60 18 38 18H-18L-44 44L-38 18Q-60 18-60-4Z" fill="#fff" width={4} />
);

export const Pigeon = () => (
  <>
    <path d="M-6 0V-14M8 0V-14" stroke="#ff8a3d" strokeWidth="5" strokeLinecap="round" />
    <Shape d="M-30-40Q-32-62-16-64Q-2-64 0-46Q20-44 46-22Q20-4-8-10Q-30-16-30-40Z" fill="#94a9bf" shade="M-10-16Q20-20 46-26V-4H-20Z" width={4} />
    <Shape d="M-30-50L-46-44L-29-42Z" fill="#ffcf33" width={3} />
    <circle cx="-17" cy="-52" r="5" fill="#fff" stroke={INK} strokeWidth="2.5" /><circle cx="-18" cy="-52" r="1.5" fill={INK} />
    <path d="M2-34Q20-34 30-20" fill="none" stroke={INK} strokeWidth="3" />
  </>
);

export const Sock = ({ color, stripe }: { color: string; stripe: string }) => (
  <>
    <Shape d="M-16-80H18V-26Q18-4-6-2L-34 0Q-48-2-44-16Q-40-26-16-32Z" fill={color} shade="M6-84H22V-4H-4Q10-20 6-84Z" width={4}>
      <path d="M-18-68H20V-56H-18ZM-18-46H20V-36H-18Z" fill={stripe} />
    </Shape>
    <Moving x={0} y={-22} motion="do-blink">
      <circle cx="-16" cy="0" r="6" fill="#fff" stroke={INK} strokeWidth="2.5" /><circle cx="0" cy="-2" r="6" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <circle cx="-16" cy="0" r="2" fill={INK} /><circle cx="0" cy="-2" r="2" fill={INK} />
    </Moving>
  </>
);

export const PieWhole = () => (
  <>
    <Shape d="M-34-6Q-30-26 0-28Q30-26 34-6Z" fill="#e8a54a" light="M-26-8Q-20-22-4-24L-10-8Z" width={4} />
    <path d="M-10-20L-6-12M2-22V-12M14-20L10-12" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <Shape d="M-38-8H38L28 10H-28Z" fill="#b4b8c4" width={4} />
  </>
);

/** A giant foam glove, wide open. */
export const FoamHand = ({ color }: { color: string }) => (
  <Shape
    d="M-20 44H20V22Q40 8 54-16Q60-30 48-34Q38-36 28-16L30-62Q30-74 20-74Q11-74 10-62L8-32L4-78Q2-90-7-89Q-16-88-15-76L-12-32L-24-68Q-29-79-38-75Q-46-71-42-60L-30-22L-44-38Q-53-46-60-39Q-66-32-58-22L-20 24Z"
    fill={color} shade="M14 50V24Q34 10 60-30V50Z" width={4}
  />
);
