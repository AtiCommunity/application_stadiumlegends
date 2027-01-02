/** What the places are made of. The floor starts at 330: the player stands in front of it. Only 200 to 600 shows on a phone. */
import type { ReactNode } from "react";
import { INK, Shape } from "../character/ink.tsx";

export const Scenery = ({ children }: { children: ReactNode }) => (
  <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{children}</svg>
);

export const Floor = ({ color, edge = color }: { color: string; edge?: string }) => (
  <>
    <path d="M-10 330H810V530H-10Z" fill={color} />
    <path d="M-10 330H810V350H-10Z" fill={edge} />
    <path d="M-10 330H810" stroke={INK} strokeWidth="4" />
  </>
);

export const times = (count: number) => Array.from({ length: count }, (_, index) => index);

/** Drawn twice, one after the other, so that it can go by without an end. */
export const Stand = () => (
  <>
    <Shape d="M0 110H800V330H0Z" fill="#7f93a8" width={4} />
    {times(4).map((row) => (
      <g key={row}>
        <path d={`M0 ${150 + row * 46}H800`} stroke="#5d7188" strokeWidth="6" />
        {times(20).map((seat) => <rect key={seat} x={seat * 40 + 8} y={128 + row * 46} width="24" height="20" rx="5" fill={(seat * 7 + row * 3) % 5 ? "#ff5a4d" : "#ffcf33"} stroke={INK} strokeWidth="3" />)}
      </g>
    ))}
    {[120, 520].map((x) => <Shape key={x} d={`M${x} 40H${x + 16}V330H${x}Z`} fill="#dfe5ee" width={4} />)}
    <Shape d="M0 24H800V54H0Z" fill="#1f7a53" width={4} />
  </>
);

export const Goal = ({ posts = "#fff" }: { posts?: string }) => (
  <>
    <path d={times(15).map((cord) => `M${230 + cord * 24} 190V336`).join("") + times(6).map((cord) => `M216 ${206 + cord * 24}H584`).join("")} stroke={posts} strokeWidth="2.5" opacity=".6" />
    <path d="M212 342V184H588V342" fill="none" stroke={INK} strokeWidth="18" strokeLinejoin="round" />
    <path d="M212 340V184H588V340" fill="none" stroke={posts} strokeWidth="10" strokeLinejoin="round" />
  </>
);
