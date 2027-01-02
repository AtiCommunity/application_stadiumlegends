/** Around the game: the sky, a lawn nobody mows, a ball too large for anyone and its only supporter. Decoration only. */
import { INK } from "./character/ink.tsx";

const CLOUD = "M-60 16C-84 16 -82 -8 -60 -8C-58 -30 -28 -34 -18 -18C-6 -40 34 -34 34 -10C60 -16 72 14 48 16Z";
const CLOUDS = [[150, 150, 1.5], [470, 70, 0.9], [1230, 60, 1], [1440, 130, 1.6], [60, 380, 1], [1560, 380, 1.1]] as const;

// Blades of uneven height, always the same ones.
const BLADES = Array.from({ length: 110 }, (_, index) => {
  const x = index * 15 + ((index * 37) % 11);
  const height = 60 + ((index * 53) % 70);
  const lean = ((index * 29) % 41) - 20;
  return { d: `M${x - 9} 905Q${x + lean * 0.2} ${905 - height * 0.6} ${x + lean} ${900 - height}Q${x + 11} ${905 - height * 0.5} ${x + 11} 905Z`, light: index % 3 !== 0 };
});

const PATCH = "M0 -58L55 -18L34 47L-34 47L-55 -18Z";

function Ball() {
  return (
    <g transform="translate(150 690) rotate(-14)">
      <circle r="205" fill="#fff" />
      <path d="M150 -140A205 205 0 1 1 -150 140A240 240 0 0 0 150 -140Z" fill="#c3cede" />
      <g fill="#2b333d" stroke={INK} strokeWidth="5" strokeLinejoin="round">
        <path d={PATCH} />
        <path d="M-38 -201L0 -160L38 -201A205 205 0 0 0 -38 -201Z" />
        <path d="M181 -96L146 -48L204 -14A205 205 0 0 0 181 -96Z" />
        <path d="M-181 -96L-146 -48L-204 -14A205 205 0 0 1 -181 -96Z" />
        <path d="M84 187L96 128L153 136A205 205 0 0 1 84 187Z" />
        <path d="M-84 187L-96 128L-153 136A205 205 0 0 0 -84 187Z" />
      </g>
      <path d="M0 -58V-160M55 -18L146 -48M34 47L96 128M-34 47L-96 128M-55 -18L-146 -48" stroke={INK} strokeWidth="5" />
      <circle r="205" fill="none" stroke={INK} strokeWidth="8" />
    </g>
  );
}

/** A mole with a scarf, out of its hole for the match. Around 0,0, 190 wide. */
export function Mole() {
  return (
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="52" rx="96" ry="26" fill="#6e4520" />
      <path d="M-56 52V-30C-56 -112 56 -112 56 -30V52Z" fill="#5b5566" />
      <path d="M-58 2C-20 22 20 22 58 2V30C20 48 -20 48 -58 30Z" fill="#ff5a4d" />
      <path d="M26 20L44 86L66 78L52 14Z" fill="#ffcf33" />
      <circle cx="-22" cy="-44" r="15" fill="#fff" />
      <circle cx="22" cy="-44" r="15" fill="#fff" />
      <path d="M-18 -42v2M18 -42v2" strokeWidth="8" />
      <ellipse cy="-20" rx="17" ry="12" fill="#ff9db0" />
      <path d="M-8 -6h16v14h-16ZM0 -6V8" fill="#fff" strokeWidth="3.5" />
    </g>
  );
}

export function Backdrop() {
  return (
    <svg className="backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="backdrop-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1767d8" />
          <stop offset=".85" stopColor="#8fd0ff" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#backdrop-sky)" />
      {CLOUDS.map(([x, y, scale]) => (
        <path key={x} d={CLOUD} transform={`translate(${x} ${y}) scale(${scale})`} fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      ))}
      <path d="M-10 800Q800 750 1610 800V910H-10Z" fill="#35972a" stroke={INK} strokeWidth="4" />
      <Ball />
      <g transform="translate(1490 800)"><Mole /></g>
      {BLADES.map(({ d, light }) => <path key={d} d={d} fill={light ? "#3fae22" : "#237016"} stroke={INK} strokeWidth="2.5" />)}
    </svg>
  );
}
