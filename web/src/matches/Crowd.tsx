/** What is behind the players: the crowd, the boards, the grass and the two goals. Decoration only. */
import { memo, useId } from "react";
import { HAIR_COLORS, SKIN_TONES } from "../character/palette.ts";
import { INK } from "../character/ink.tsx";

/** Much wider than any scene, which is low on a laptop: the scenery has to go by. */
const WIDTH = 3600;
const SEATS = 67;
const BOARD = 200;

/** Each fan: skin, hair, mouth, and arms when they are up. Shirts take the colour of the club. */
const FANS = [
  { skin: 0, hair: 0, mouth: "M-9 8Q0 20 9 8Z", arms: true },
  { skin: 4, hair: 1, mouth: "M-7 11Q0 6 8 11", arms: false },
  { skin: 1, hair: 2, mouth: "M-6 7Q0 22 6 7Z", arms: false },
  { skin: 3, hair: 3, mouth: "M-8 9Q0 15 9 7", arms: true },
  { skin: 5, hair: 4, mouth: "M-9 7Q0 21 9 7Z", arms: true },
  { skin: 2, hair: 6, mouth: "M-6 12L7 10", arms: false },
] as const;

const HAIRS = [
  "M-23 -4C-26 -34 26 -34 23 -4C14 -16 -12 -18 -23 -4Z",
  "M-25 2C-36 -36 34 -40 25 2C20 -12 6 -18 -4 -15C-14 -14 -22 -8 -25 2Z",
  "M-22 -6L-20 -28L-10 -20L0 -34L8 -20L20 -28L22 -6C10 -16 -10 -16 -22 -6Z",
];

function Fan({ index }: { index: number }) {
  const { skin, hair, mouth, arms } = FANS[index]!;
  const { middle } = SKIN_TONES[skin]!;
  return (
    <g transform="scale(.82)" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
      {arms && <path d="M-26 44L-40 4L-30 0L-14 34ZM26 44L40 4L30 0L14 34Z" fill={middle} />}
      <path d="M-32 84C-34 46 -24 28 0 28C24 28 34 46 32 84Z" fill="currentColor" />
      <path d="M-13 28L13 28L11 40L-11 40Z" fill="#fff6df" />
      <path d="M-22 -6C-22 -30 22 -30 22 -6C24 18 12 30 0 30C-12 30 -24 18 -22 -6Z" fill={middle} />
      <path d={HAIRS[index % HAIRS.length]} fill={HAIR_COLORS[hair]![0]} />
      <circle cx="-8" cy="-2" r="5" fill="#fff" strokeWidth="2" />
      <circle cx="8" cy="-2" r="5" fill="#fff" strokeWidth="2" />
      <path d="M-7 -2h.1M7 -2h.1" strokeWidth="4.5" />
      <path d={mouth} fill={mouth.endsWith("Z") ? "#5d0f1a" : "none"} strokeWidth="2.6" />
    </g>
  );
}

const Goal = ({ flip = false }: { flip?: boolean }) => (
  <g transform={flip ? `translate(${WIDTH} 0) scale(-1 1)` : undefined}>
    <path d="M0 92L62 92L62 232L0 250Z" fill="#fff" opacity=".22" />
    <path d="M12 92V246M26 92V242M40 92V238M0 112H62M0 134H62M0 156H62M0 178H62M0 200H62M0 222H62" stroke="#fff" strokeWidth="2" opacity=".7" fill="none" />
    <path d="M-4 90H66V236" fill="none" stroke={INK} strokeWidth="15" strokeLinejoin="round" />
    <path d="M-4 90H66V233" fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" />
  </g>
);

/** Home fans on the left, away fans on the right, a few lost ones in between. */
export const Crowd = memo(function Crowd({ home, away }: { home: string; away: string }) {
  const id = useId();
  return (
    <svg viewBox={`0 0 ${WIDTH} 260`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>{FANS.map((_, index) => <g key={index} id={`${id}${index}`}><Fan index={index} /></g>)}</defs>
      <rect width={WIDTH} height="260" fill="#3a3550" />
      {[0, 1].map((row) => (
        <g key={row} className="fans">
          {Array.from({ length: SEATS }, (_, seat) => {
            const side = seat + ((seat * 7 + row * 5) % 9) - 4 < SEATS / 2 ? home : away;
            return <use key={seat} href={`#${id}${(seat * 5 + row * 2 + (seat >> 2)) % FANS.length}`} x={seat * 54 + 8 + row * 27} y={30 + row * 46 + ((seat * 3) % 4) * 3} color={side} />;
          })}
        </g>
      ))}
      <rect y="136" width={WIDTH} height="42" fill="#c3cad8" />
      <path d={`M0 136H${WIDTH}M0 178H${WIDTH}${Array.from({ length: WIDTH / BOARD }, (_, board) => `M${board * BOARD + 100} 136V178`).join("")}`} stroke={INK} strokeWidth="4" />
      {/* The grass goes on below the view, under the names. */}
      <rect y="178" width={WIDTH} height="162" fill="#3f9a28" />
      {Array.from({ length: WIDTH / 240 }, (_, band) => <path key={band} d={`M${band * 240} 180h120l-40 160h-120Z`} fill="#378a22" />)}
      <path d={`M0 196H${WIDTH}M${WIDTH / 2} 196L${WIDTH / 2 - 20} 324M330 196L210 324M${WIDTH - 330} 196L${WIDTH - 210} 324`} stroke="#fff" strokeWidth="5" opacity=".85" />
      <Goal />
      <Goal flip />
    </svg>
  );
});
