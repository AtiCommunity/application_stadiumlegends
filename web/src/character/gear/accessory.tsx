import type { FC } from "react";
import { INK, Ink, Shape } from "../ink.tsx";
import { Bands, Line } from "./prints.tsx";

const FanScarf = () => (
  <>
    <Shape d="M18 24L46 20L52 118L22 122Z" fill="#e5304a" shade="M40 10L70 10L70 130L42 130Z" width={4.4}><Bands from={30} step={30} count={4} height={14} fill="#fff" /></Shape>
    <Line d="M26 122L26 132M33 121L33 131M40 120L41 130M47 119L48 129" width={4.4} />
    <Shape d="M-50 10C-20 34 20 34 50 10L54 30C24 56 -24 56 -54 30Z" fill="#e5304a" width={4.6}>
      {[-44, -14, 16, 46].map((x) => <path key={x} d={`M${x - 7} 0h14v60h-14Z`} fill="#fff" />)}
    </Shape>
  </>
);

const ChocolateMedal = () => (
  <>
    <Line d="M-30 14L0 74L30 14" width={17} /><Line d="M-30 14L0 74L30 14" width={9} color="#3f7fd8" />
    <circle cy="92" r="27" fill="#ffc21a" stroke={INK} strokeWidth="5" />
    <circle cy="92" r="19" fill="none" stroke="#b97c0c" strokeWidth="3" />
    {/* Someone could not wait. */}
    <Shape d="M28 78C20 78 22 88 14 88C16 98 24 96 22 106C32 102 34 88 28 78Z" fill="#6b3a1c" width={3} />
    <Line d="M-6 86L0 82L0 102M-7 102L7 102" width={5} color="#7d5206" />
  </>
);

const BumBag = () => (
  <>
    <Line d="M-62 128C-30 140 30 140 62 128" width={13} /><Line d="M-62 128C-30 140 30 140 62 128" width={6} color="#26335c" />
    <Shape d="M-38 122C-20 114 20 114 38 122C46 138 40 158 26 162L-26 162C-40 158 -46 138 -38 122Z" fill="#ff5fa2" shade="M16 110L50 110L50 170L10 170Z" width={4.6}>
      <path d="M-50 138L50 128L50 138L-50 150Z" fill="#26d0c0" />
    </Shape>
    <Line d="M-30 128L26 126" width={3.4} /><Line d="M26 126L32 134" width={4.4} color="#ffcf33" />
  </>
);

const OfficeTie = () => (
  <>
    <Shape d="M-26 2L0 22L26 2L30 14L4 34L-4 34L-30 14Z" fill="#fff" width={3.6} />
    <Shape d="M-8 32L8 32L20 112L0 134L-20 112Z" fill="#8a2f9c" shade="M4 20L30 20L30 140L6 140Z" width={4.4}>
      <Bands from={44} step={22} count={5} height={8} fill="#ffcf33" slope={22} />
    </Shape>
    <Shape d="M-12 20L12 20L8 36L-8 36Z" fill="#8a2f9c" width={4} />
    <path d="M-8 98C-2 92 6 98 2 106C-4 110 -10 106 -8 98Z" fill="#c9742a" />
  </>
);

const SAUSAGES = [[-46, 30, 62], [-34, 62, 48], [-13, 82, 14], [13, 82, -14], [34, 62, -48], [46, 30, -62]] as const;

const SausageNecklace = () => SAUSAGES.map(([x, y, angle]) => (
  <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Shape d="M-14 -8C-4 -2 4 -2 14 -8C22 -8 22 6 14 8C4 12 -4 12 -14 8C-22 6 -22 -8 -14 -8Z" fill="#c9562f" light="M-12 -4C-4 1 4 1 12 -4L12 -1C4 4 -4 4 -12 -1Z" width={4} />
  </g>
));

const AlarmClock = () => (
  <>
    <Line d="M-34 14L-6 58M34 14L6 58" width={9} /><Line d="M-34 14L-6 58M34 14L6 58" width={4} color="#ffcf33" />
    <Line d="M-20 122L-28 132M20 122L28 132" width={7} />
    <Shape d="M-34 72C-40 54 -18 46 -10 58Z" fill="#ffcf33" width={4} /><Shape d="M34 72C40 54 18 46 10 58Z" fill="#ffcf33" width={4} />
    <circle cy="94" r="33" fill="#e5304a" stroke={INK} strokeWidth="5" /><circle cy="94" r="24" fill="#fff" stroke={INK} strokeWidth="3" />
    <Line d="M0 94L0 78M0 94L11 99" width={5} />
    <Line d="M-50 78L-60 72M-50 92L-62 92M50 78L60 72M50 92L62 92" width={4} color="#ffe14a" />
  </>
);

const DuckRing = () => (
  <>
    <Shape d="M-84 118C-88 96 -60 92 -40 104C-16 112 16 112 40 104C60 92 88 96 84 118C84 148 40 158 0 158C-40 158 -84 148 -84 118Z" fill="#ffd62e" shade="M-90 134C-40 150 40 150 90 134L90 170L-90 170Z" light="M-72 112C-70 104 -60 104 -50 108C-60 110 -66 114 -70 122Z" />
    <Shape d="M26 112C14 90 20 60 46 60C70 60 76 86 62 100C64 108 62 114 56 120Z" fill="#ffd62e" shade="M58 56L90 56L90 126L60 126C70 100 70 80 58 56Z" width={4.6} />
    <Shape d="M28 82C14 78 4 84 2 90C12 98 24 96 32 92Z" fill="#ff7a1e" width={4} />
    <circle cx="42" cy="78" r="5" fill={INK} /><circle cx="40.5" cy="76.5" r="1.6" fill="#fff" />
    <Ink width={3.4} strokes={[[-50, 126, -30, 134, -10, 130]]} />
  </>
);

/** Carried like a baby, whistles like an adult. */
const PocketReferee = () => (
  <>
    <Line d="M-44 14C-40 40 -36 56 -28 70M44 14C40 40 36 56 28 70" width={12} /><Line d="M-44 14C-40 40 -36 56 -28 70M44 14C40 40 36 56 28 70" width={5} color="#b8864a" />
    <Line d="M26 74L46 54" width={11} /><Line d="M26 74L46 54" width={4.4} color="#f7bfa0" />
    <Shape d="M40 30L58 34L54 58L36 54Z" fill="#e5304a" width={3.6} />
    <circle cy="56" r="20" fill="#f7bfa0" stroke={INK} strokeWidth="4.6" />
    <path d="M-20 50C-18 34 18 34 20 50C10 42 -10 42 -20 50Z" fill={INK} />
    <circle cx="-7" cy="54" r="2.8" fill={INK} /><circle cx="7" cy="54" r="2.8" fill={INK} />
    <Line d="M-13 47L-3 50M13 47L3 50" width={3.4} />
    <Shape d="M-5 63L9 63L9 71L-1 71Z" fill="#d5dbe4" width={2.8} />
    <Shape d="M-28 74C-14 80 14 80 28 74L30 118C16 132 -16 132 -30 118Z" fill="#33323f" width={4.6}>
      <path d="M-30 70h60v18h-60Z" fill="#ffe14a" />
    </Shape>
    <Shape d="M-32 92C-14 100 14 100 32 92L30 124C16 136 -16 136 -30 124Z" fill="#b8864a" width={4.4} />
    <Line d="M-18 132L-20 146M18 132L20 146" width={9} />
  </>
);

export const ACCESSORIES: Record<string, FC> = {
  "fan-scarf": FanScarf,
  "chocolate-medal": ChocolateMedal,
  "bum-bag": BumBag,
  "office-tie": OfficeTie,
  "sausage-necklace": SausageNecklace,
  "alarm-clock": AlarmClock,
  "duck-ring": DuckRing,
  "pocket-referee": PocketReferee,
};
