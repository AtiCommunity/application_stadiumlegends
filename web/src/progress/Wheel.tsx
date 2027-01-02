/** The wheel of the day. Each part is as large as its chance. */
import type { ReactNode, RefObject } from "react";
import { WHEEL, type Prize } from "../../../server/src/game/daily.ts";
import { INK, Ink, Shape } from "../character/ink.tsx";
import { CoinIcon, MegaphoneIcon, ShopIcon, SnacksIcon, StarIcon } from "../icons.tsx";

/** A plate under its silver cover: nobody knows what is inside. */
const Meal = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <Shape d="M-25 12Q-25-17 0-17Q25-17 25 12Z" fill="#dfe5ee" shade="M8-20L30-20L30 16L-10 16Q14 8 8-20Z" />
    <Shape d="M-30 12L30 12L24 21L-24 21Z" fill="#ff5a4d" />
    <circle cy="-21" r="4.5" fill="#ffcf33" stroke={INK} strokeWidth="4" />
    <Ink strokes={[[-16, 2, -13, -6, -6, -9]]} width={3} />
  </svg>
);

const Purse = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <Shape d="M-9-14L-15-27L-5-23L1-29L6-23L15-27L9-14Q30 4 24 20Q20 28 0 28Q-20 28-24 20Q-30 4-9-14Z" fill="#c98a4b" shade="M8-30H32V32H2Q20 8 8-14Z" />
    <path d="M-12-13H12" stroke={INK} strokeWidth="8" strokeLinecap="round" /><path d="M-12-13H12" stroke="#ffcf33" strokeWidth="3" strokeLinecap="round" />
    <circle cy="8" r="10" fill="#ffcf33" stroke={INK} strokeWidth="3.5" />
  </svg>
);

const Crown = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <Shape d="M-25 20L-29-14L-13 0L0-25L13 0L29-14L25 20Z" fill="#ffcf33" shade="M8-28H32V26H4Q14 4 8-28Z" />
    <path d="M-15 11H15" stroke="#e8413a" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

const PRIZES: Record<Prize, { icon: ReactNode; fill: string }> = {
  coins: { icon: <CoinIcon />, fill: "#2f6fb5" },
  purse: { icon: <Purse />, fill: "#1f8f8a" },
  dish: { icon: <Meal />, fill: "#f0803c" },
  drink: { icon: <SnacksIcon />, fill: "#4f9f3a" },
  popularity: { icon: <MegaphoneIcon />, fill: "#b0489f" },
  star: { icon: <StarIcon />, fill: "#6a3fa8" },
  item: { icon: <ShopIcon />, fill: "#d8402a" },
  legendary: { icon: <Crown />, fill: "#fff3b0" },
};

export const PrizeIcon = ({ prize }: { prize: Prize }) => PRIZES[prize].icon;

/** In degrees, clockwise from the top. */
const PARTS = WHEEL.map(({ prize, chance }, index) => {
  const from = WHEEL.slice(0, index).reduce((sum, part) => sum + part.chance, 0) * 3.6;
  return { prize, from, size: chance * 3.6 };
});

/** How far the wheel has turned when the pointer shows this part: at `where`, from 0 to 1, between its edges. */
export const turnTo = (part: number, where = 0.5): number => 360 - PARTS[part]!.from - PARTS[part]!.size * where;

const RADIUS = 100;
const at = (degrees: number, radius = RADIUS) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(radius * Math.sin(angle)).toFixed(2)} ${(-radius * Math.cos(angle)).toFixed(2)}`;
};

/** Decorative: the chances and the result are written next to it. */
export function Wheel({ disc, turn }: { disc: RefObject<SVGSVGElement | null>; turn: number }) {
  return (
    <div className="wheel" aria-hidden="true">
      <svg ref={disc} className="wheel-disc" viewBox="-112 -112 224 224" style={{ transform: `rotate(${turn}deg)` }}>
        <circle r="107" fill="#ffcf33" stroke={INK} strokeWidth="5" />
        {PARTS.map(({ prize, from, size }) => (
          <path key={from} d={`M0 0L${at(from)}A${RADIUS} ${RADIUS} 0 0 1 ${at(from + size)}Z`} fill={PRIZES[prize].fill} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        ))}
        {PARTS.map(({ prize, from, size }) => {
          // What fits in a narrow part is smaller, and further out.
          const [width, out] = size < 10 ? [11, 83] : size < 25 ? [24, 78] : [36, 68];
          return (
            <g key={from} transform={`rotate(${from + size / 2}) translate(0 ${-out})`}>
              <svg x={-width / 2} y={-width / 2} width={width} height={width} viewBox="0 0 64 64">{PRIZES[prize].icon}</svg>
            </g>
          );
        })}
        {PARTS.map(({ from }) => <circle key={from} r="3" transform={`rotate(${from}) translate(0 -103.5)`} fill="#fff" stroke={INK} strokeWidth="1.5" />)}
      </svg>
      <svg className="wheel-pointer" viewBox="-112 -112 224 224">
        <circle r="17" fill="#ffcf33" stroke={INK} strokeWidth="5" />
        <g transform="scale(.55)"><Shape d="M0-20L6-7L20-6L9 4L12 18L0 11L-12 18L-9 4L-20-6L-6-7Z" fill="#fff" width={4} /></g>
        <path d="M-10-111H10L0-92Z" fill="#e8413a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
