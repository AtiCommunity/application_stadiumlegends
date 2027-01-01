import type { FC, ReactNode } from "react";
import { Both } from "../body.tsx";
import { INK, Ink, Shape, usePaint } from "../ink.tsx";
import { Bands, Line } from "./prints.tsx";

// Higher than the socks of the first day, so that the pattern can be seen.
const SOCK = "M-58 226C-46 219 -32 219 -20 226C-20 242 -24 250 -24 262L-50 262C-52 250 -60 242 -58 226Z";

/** A pair. The print may differ from one leg to the other. */
const Pair = ({ fill, print, over }: { fill: string | ((right: boolean) => string); print?: (right: boolean) => ReactNode; over?: ReactNode }) => (
  <Both>
    {(right) => (
      <>
        <Shape
          d={SOCK}
          fill={typeof fill === "string" ? fill : fill(right)}
          shade={right ? "M-64 218L-50 218L-46 266L-64 266Z" : "M-30 218L-14 218L-14 266L-34 266Z"}
          width={4.4}
        >
          {print?.(right)}
        </Shape>
        {over}
      </>
    )}
  </Both>
);

const OddSocks = () => (
  <Pair
    fill={(right) => (right ? "#ffcf33" : "#e5304a")}
    print={(right) => (right
      ? [[-50, 232], [-34, 230], [-42, 242], [-28, 246], [-48, 254]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="4.4" fill="#3f7fd8" />)
      : <Bands from={226} step={14} count={3} height={7} fill="#fff" />)}
  />
);

function HoleySocks() {
  const paint = usePaint();
  return (
    <Pair
      fill="#8f8a80"
      over={(
        <>
          <Shape d="M-48 236C-42 230 -32 234 -34 242C-38 250 -50 246 -48 236Z" fill={paint("skin")} width={3} />
          <Shape d="M-32 250C-28 248 -26 252 -28 256C-32 258 -35 254 -32 250Z" fill={paint("skin")} width={2.6} />
          <Line d="M-58 226L-62 234M-46 222L-47 216M-30 222L-27 216" width={3} color="#8f8a80" />
        </>
      )}
    />
  );
}

const ChristmasSocks = () => (
  <Pair
    fill="#d22b3f"
    print={() => (
      <>
        <path d="M-64 216L-14 216L-14 230L-64 230Z" fill="#fff" />
        <path d="M-40 234L-30 250L-36 250L-28 260L-52 260L-44 250L-50 250Z" fill="#2f8a57" />
        <circle cx="-40" cy="234" r="3" fill="#ffd23f" />
      </>
    )}
  />
);

const BubbleWrap = () => (
  <Pair
    fill="#d9f1fb"
    print={() => Array.from({ length: 20 }, (_, index) => (
      <circle key={index} cx={-60 + (index % 5) * 11} cy={224 + Math.floor(index / 5) * 11} r="4.6" fill="#fff" stroke="#79b8d4" strokeWidth="2" />
    ))}
    over={<Shape d="M-60 240L-18 240L-18 247L-60 247Z" fill="#c9a66b" width={2.4} />}
  />
);

const LegWarmers = () => (
  <Both>
    {(right) => (
      <>
        {[254, 242, 230, 220].map((y, index) => (
          <Shape key={y} d={`M${-62 + index} ${y}C${-66 + index} ${y - 10} ${-14 - index} ${y - 10} ${-18 - index} ${y}C${-14 - index} ${y + 10} ${-66 + index} ${y + 10} ${-62 + index} ${y}Z`} fill={index % 2 ? "#ff6fb0" : "#7b4fe0"} width={3.6} shade={right ? "M-70 200L-52 200L-52 270L-70 270Z" : "M-28 200L-8 200L-8 270L-28 270Z"} />
        ))}
      </>
    )}
  </Both>
);

const MummyBandages = () => (
  <Pair
    fill="#efe6cf"
    over={(
      <>
        <Ink width={3.4} strokes={[[-58, 234, -40, 232, -21, 228], [-57, 236, -40, 244, -22, 242], [-54, 250, -40, 246, -22, 246], [-51, 252, -38, 260, -25, 258]]} />
        <Line d="M-22 240C-10 244 -14 254 -6 258" width={8} /><Line d="M-22 240C-10 244 -14 254 -6 258" width={3.6} color="#efe6cf" />
      </>
    )}
  />
);

const BankerSocks = () => (
  <Pair
    fill="#26335c"
    print={() => (
      <>
        <path d="M-40 220L-28 234L-40 248L-52 234ZM-40 250L-30 262L-50 262Z" fill="#c9a34a" />
        <path d="M-64 234L-52 248L-64 262ZM-16 234L-28 248L-16 262Z" fill="#8a2f44" />
        <Line d="M-64 220L-28 262M-16 220L-52 262" width={1.8} color="#fff" />
      </>
    )}
    over={<><Line d="M-58 224L-20 224" width={6} /><circle cx="-54" cy="230" r="3.4" fill="#d5dbe4" stroke={INK} strokeWidth="2" /></>}
  />
);

const WingedSocks = () => (
  <Pair
    fill="#ffd23f"
    over={(
      <>
        <Shape d="M-56 244C-72 246 -84 236 -84 218C-78 224 -74 222 -74 214C-68 220 -64 220 -62 212C-54 222 -50 234 -56 244Z" fill="#fff" width={3.4} />
        <Ink width={2.6} strokes={[[-76, 228, -68, 234, -60, 234], [-68, 222, -62, 228, -57, 228]]} />
      </>
    )}
  />
);

export const SOCKS: Record<string, FC> = {
  "odd-socks": OddSocks,
  "holey-socks": HoleySocks,
  "christmas-socks": ChristmasSocks,
  "bubble-wrap": BubbleWrap,
  "leg-warmers": LegWarmers,
  "mummy-bandages": MummyBandages,
  "banker-socks": BankerSocks,
  "winged-socks": WingedSocks,
};
