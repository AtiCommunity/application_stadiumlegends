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

/** From mud to a lawn mown in stripes, with golden lines. `tufts`: one in so many is left. */
const TURFS = [
  { far: "#94632f", near: "#6e4520", line: null, patches: "#4f3016", stripes: false, tufts: 9 },
  { far: "#a98245", near: "#80602f", line: "#e8d9b0", patches: "#6f9a35", stripes: false, tufts: 3 },
  { far: "#5f9a33", near: "#467a22", line: "#fff", patches: "#9a7a3c", stripes: false, tufts: 2 },
  { far: "#3f9a28", near: "#2c7a1c", line: "#fff", patches: null, stripes: false, tufts: 1 },
  { far: "#3fa52a", near: "#2c841c", line: "#fff", patches: null, stripes: true, tufts: 1 },
  { far: "#35ad2c", near: "#238a1f", line: "#ffcf33", patches: null, stripes: true, tufts: 1 },
] as const;
const VILLAGE = 3;

const PATCHES = [[90, 428, 60, 7], [330, 414, 74, 7], [610, 424, 84, 8], [210, 470, 90, 10], [500, 462, 96, 9], [730, 478, 70, 10]] as const;

/** The village pitch. `flag`: the one of the corner. `turf`: what grows there, from mud to a royal lawn. */
export function Pitch({ flag = true, turf = VILLAGE }: { flag?: boolean; turf?: number }) {
  const { far, near, line, patches, stripes, tufts } = TURFS[turf]!;
  return (
    <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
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
      <path d="M-10 410Q400 372 810 410L810 530L-10 530Z" fill={far} stroke={INK} strokeWidth="3" />
      {line && <path d="M-10 440Q400 402 810 440L810 448Q400 410 -10 448Z" fill={line} opacity=".85" />}
      <path d="M-10 484Q400 446 810 484L810 530L-10 530Z" fill={near} />
      {stripes && [0, 1, 2, 3, 4].map((stripe) => {
        const x = stripe * 160 + 40;
        return <path key={stripe} d={`M${400 + (x - 400) * 0.9} ${409 - 19 * (1 - ((x - 400) / 400) ** 2)}h72L${400 + (x - 400) * 1.2 + 96} 530h-96Z`} fill="#fff" opacity=".13" />;
      })}
      {patches && PATCHES.map(([x, y, width, height]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={width} ry={height} fill={patches} />
          {/* Rain water, where nothing grows. */}
          {turf === 0 && <ellipse cx={x + 6} cy={y + 1} rx={width * 0.6} ry={height * 0.5} fill="#9fc4d8" stroke={INK} strokeWidth="2" />}
        </g>
      ))}
      {flag && (
        <>
          <path d="M252 462L248 340L254 339L259 462Z" fill="#f2e6c8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M253 342C270 332 280 352 298 340C294 356 298 362 302 372C284 382 272 362 255 374Z" fill="#ffce1f" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        </>
      )}
      {GRASS.filter((_, index) => index % tufts === 0).map(({ d, light }) => <path key={d} d={d} fill={light ? "#3fae22" : "#237016"} stroke={INK} strokeWidth="1.5" />)}
    </svg>
  );
}

/** A character on the village pitch. */
export function Scene({ children }: { children: ReactNode }) {
  return <div className="scene"><Pitch />{children}</div>;
}
