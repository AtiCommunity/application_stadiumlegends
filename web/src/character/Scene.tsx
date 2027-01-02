/** Backdrops behind the characters. Decoration only. */
import type { ReactNode } from "react";
import { INK } from "./ink.tsx";

const CLOUD = "M-60 16C-84 16 -82 -8 -60 -8C-58 -30 -28 -34 -18 -18C-6 -40 34 -34 34 -10C60 -16 72 14 48 16Z";

// Tufts of uneven height, always the same ones.
const GRASS = Array.from({ length: 60 }, (_, index) => {
  const x = index * 14 + ((index * 37) % 9);
  const height = 16 + ((index * 53) % 23);
  const lean = ((index * 29) % 17) - 8;
  return { d: `M${x - 4} 522Q${x + lean * 0.2} ${522 - height * 0.6} ${x + lean} ${516 - height}Q${x + 5} ${522 - height * 0.5} ${x + 5} 522Z`, light: index % 3 !== 0 };
});

/** A blue sky and its clouds, in a drawing of 800 by 520. */
export const Sky = () => (
  <>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1767d8" />
        <stop offset=".8" stopColor="#9ad4ff" />
      </linearGradient>
    </defs>
    <rect width="800" height="520" fill="url(#sky)" />
    {[[270, 74, 0.8], [545, 130, 0.62], [90, 150, 0.9], [700, 60, 0.75]].map(([x, y, scale]) => (
      <path key={x} d={CLOUD} transform={`translate(${x} ${y}) scale(${scale})`} fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    ))}
  </>
);

/** Grass at the very front, at the bottom of the same drawing. `every`: one tuft in so many is left. */
export const Tufts = ({ every = 1 }: { every?: number }) =>
  GRASS.filter((_, index) => index % every === 0).map(({ d, light }) => <path key={d} d={d} fill={light ? "#3fae22" : "#237016"} stroke={INK} strokeWidth="1.5" />);

/** The village pitch, and the flag of its corner. */
export const Pitch = () => (
  <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <Sky />
    <path d="M-10 410Q400 372 810 410L810 530L-10 530Z" fill="#3f9a28" stroke={INK} strokeWidth="3" />
    <path d="M-10 440Q400 402 810 440L810 448Q400 410 -10 448Z" fill="#fff" opacity=".85" />
    <path d="M-10 484Q400 446 810 484L810 530L-10 530Z" fill="#2c7a1c" />
    <path d="M252 462L248 340L254 339L259 462Z" fill="#f2e6c8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M253 342C270 332 280 352 298 340C294 356 298 362 302 372C284 382 272 362 255 374Z" fill="#ffce1f" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <Tufts />
  </svg>
);

/** A character on the village pitch. */
export function Scene({ children }: { children: ReactNode }) {
  return <div className="scene"><Pitch />{children}</div>;
}
