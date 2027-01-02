/** Makes an item look as strong as it is: dirt on the weakest, then metals, gems, crowns, wings and a piece of the sky. A legendary one keeps its colours, in glory. */
import { useId, type FC, type ReactNode } from "react";
import type { Slot } from "../../../server/src/game/gear.ts";
import type { FoodFinish, Metal } from "./finish.ts";
import { Group, INK, Ink, Shape } from "./ink.tsx";
import { Line, Star } from "./gear/prints.tsx";

/** What the greys of a drawing become, from the ink to white. */
const RAMPS: Record<Metal, readonly string[]> = {
  bronze: ["#17110f", "#6b3417", "#a8592a", "#d98a4e", "#c47238", "#f0b27c", "#ffe0bd"],
  silver: ["#17110f", "#4d586b", "#8392a8", "#c3cfde", "#a3b1c6", "#e6edf6", "#ffffff"],
  gold: ["#17110f", "#e09400", "#eba60a", "#ffc81e", "#f2ae0c", "#ffe25e", "#fffbd0"],
  diamond: ["#10162b", "#1767a8", "#2fa9e0", "#8fe6ff", "#5ccdf5", "#d3f8ff", "#ffffff"],
  space: ["#0d0a24", "#3a1490", "#7a22d0", "#e23fd0", "#8a4cff", "#55e0ff", "#f4ffff"],
};

/** The ink comes twice, so that outlines stay black. */
const channel = (ramp: readonly string[], at: number) => [ramp[0]!, ...ramp].map((color) => (Number.parseInt(color.slice(at, at + 2), 16) / 255).toFixed(3)).join(" ");

/** Light only. The dark colours are lifted, so that a black item shines as much as a white one; the ink stays black. */
const LIGHT = ".4 .68 .28 0 .02 ".repeat(3);

function MetalFilter({ id, metal }: { id: string; metal: Metal }) {
  const ramp = RAMPS[metal];
  return (
    <filter id={id} colorInterpolationFilters="sRGB">
      <feColorMatrix values={`${LIGHT}0 0 0 1 0`} />
      <feComponentTransfer>
        <feFuncR type="table" tableValues={channel(ramp, 1)} />
        <feFuncG type="table" tableValues={channel(ramp, 3)} />
        <feFuncB type="table" tableValues={channel(ramp, 5)} />
      </feComponentTransfer>
    </filter>
  );
}

/** Faded colours, and stains that stay on the item. */
const DirtFilter = ({ id }: { id: string }) => (
  <filter id={id} colorInterpolationFilters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" />
    <feColorMatrix values="0 0 0 0 .36 0 0 0 0 .27 0 0 0 0 .1 9 0 0 0 -4.9" result="stains" />
    <feColorMatrix in="SourceGraphic" type="saturate" values=".62" result="faded" />
    <feComponentTransfer in="stains" result="thin"><feFuncA type="linear" slope=".55" /></feComponentTransfer>
    <feComposite in="thin" in2="faded" operator="atop" />
  </filter>
);

type Place = readonly [x: number, y: number, scale: number, rotate?: number];

/** Where things are added on the items of a slot, or on food. `wings` holds the right one; the left one is its mirror. */
interface Places {
  middle: Place;
  rivets: readonly Place[];
  gems: readonly Place[];
  crowns: readonly Place[];
  wings: Place;
  sparks: readonly Place[];
  flies: readonly Place[];
}

const PLACES: Record<Slot | "food", Places> = {
  head: {
    middle: [0, -130, 0.85], rivets: [[-74, -84, 1], [74, -84, 1]], gems: [[0, -90, 1]], crowns: [[0, -188, 0.9]], wings: [72, -112, 0.8],
    sparks: [[-60, -150, 1.1], [52, -172, 0.8], [88, -70, 0.9]], flies: [[-88, -180, 1], [84, -160, 1]],
  },
  shirt: {
    middle: [0, 68, 0.92], rivets: [[-44, 26, 1], [44, 26, 1], [-52, 136, 1], [52, 136, 1]], gems: [[0, 58, 1.4]], crowns: [[0, 4, 0.75]], wings: [56, 30, 0.85],
    sparks: [[-34, 96, 1.2], [38, 112, 0.9], [84, 84, 0.9]], flies: [[-80, 0, 1], [86, 120, 1]],
  },
  shorts: {
    middle: [0, 174, 0.52], rivets: [[-50, 150, 0.9], [50, 150, 0.9]], gems: [[0, 150, 0.9]], crowns: [[40, 190, 0.6, 8]], wings: [58, 158, 0.55],
    sparks: [[-44, 184, 1], [60, 166, 0.7], [-62, 204, 0.7]], flies: [[-80, 142, 0.9], [82, 150, 0.9]],
  },
  socks: {
    middle: [0, 238, 0.33], rivets: [[-52, 228, 0.6], [52, 228, 0.6]], gems: [[-38, 244, 0.5], [38, 244, 0.5]], crowns: [[-39, 220, 0.4], [39, 220, 0.4]], wings: [56, 230, 0.36],
    sparks: [[-32, 254, 0.7], [46, 252, 0.6], [0, 218, 0.6]], flies: [[0, 226, 0.7], [72, 222, 0.7]],
  },
  boots: {
    middle: [0, 264, 0.42], rivets: [[-64, 282, 0.7], [64, 282, 0.7]], gems: [[-50, 272, 0.6], [50, 272, 0.6]], crowns: [[-38, 242, 0.42], [38, 242, 0.42]], wings: [54, 252, 0.48],
    sparks: [[-76, 262, 0.9], [84, 274, 0.7], [0, 244, 0.7]], flies: [[0, 250, 0.8], [96, 244, 0.8]],
  },
  gloves: {
    middle: [0, 178, 0.64], rivets: [[-90, 146, 0.8], [90, 146, 0.8]], gems: [[-84, 174, 0.8], [84, 174, 0.8]], crowns: [[-86, 136, 0.5], [86, 136, 0.5]], wings: [100, 154, 0.5],
    sparks: [[-68, 196, 1], [96, 200, 0.8], [0, 150, 0.9]], flies: [[-20, 150, 1], [34, 190, 1]],
  },
  accessory: {
    middle: [0, 90, 0.95], rivets: [], gems: [[0, 104, 1.2]], crowns: [[0, 62, 0.7]], wings: [44, 92, 0.75],
    sparks: [[-44, 56, 1.1], [46, 46, 0.9], [24, 140, 0.9]], flies: [[-76, 24, 1], [72, 60, 1]],
  },
  // Centred on 0, as the slots are.
  food: {
    middle: [0, 48, 0.55], rivets: [], gems: [[0, 76, 0.65]], crowns: [[0, 8, 0.5]], wings: [34, 44, 0.48],
    sparks: [[-38, 24, 0.7], [42, 80, 0.55], [38, 14, 0.5]], flies: [[-46, 12, 0.8], [46, 20, 0.8]],
  },
};

const at = (places: readonly Place[], Drawing: FC) =>
  places.map(([x, y, scale, rotate = 0]) => <Group key={`${x} ${y}`} x={x} y={y} scale={scale} rotate={rotate}><Drawing /></Group>);

const GEMS: Record<Metal, readonly [light: string, dark: string]> = {
  bronze: ["#7fe08a", "#1f8a3c"], silver: ["#6fb4ff", "#1d4fc0"], gold: ["#ff6f7c", "#b80d2c"], diamond: ["#ffe98a", "#f0a400"], space: ["#a8ffe6", "#12b38e"],
};

/** One component for each metal, always the same one: a new one on every drawing would be taken out of the page and put back, and the press of a mouse would be lost in between. */
const forMetal = (make: (metal: Metal) => FC) => {
  const made: Partial<Record<Metal, FC>> = {};
  return (metal: Metal): FC => (made[metal] ??= make(metal));
};

const gemOf = forMetal((metal) => function Gem() {
  const [light, dark] = GEMS[metal];
  return (
    <Shape d="M-13 -9L-7 -15L7 -15L13 -9L0 15Z" fill={dark} width={4}>
      <path d="M-14 -9L-7 -15L7 -15L14 -9L5 -9L0 15L-5 -9Z" fill={light} />
      <path d="M-7 -14L0 -14L-4 -9L-11 -9Z" fill="#fff" opacity=".8" />
    </Shape>
  );
});

const rivetOf = forMetal((metal) => function Rivet() {
  return (
    <>
      <circle r="6.5" fill={RAMPS[metal][3]} stroke={INK} strokeWidth="3.4" />
      <circle cx="-2" cy="-2" r="2" fill="#fff" />
    </>
  );
});

const crownOf = forMetal((metal) => function Crown() {
  const [, , dark, light] = RAMPS[metal];
  return (
    <>
      <Shape d="M-30 16L-36 -14L-17 0L0 -24L17 0L36 -14L30 16C12 21 -12 21 -30 16Z" fill={light!} shade="M8 -30L44 -30L44 30L14 30Z" width={4.4}>
        <path d="M-40 7C-14 13 14 13 40 7V24H-40Z" fill={dark} />
      </Shape>
      {[[-36, -15], [0, -25], [36, -15]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#ff5468" stroke={INK} strokeWidth="3" />)}
    </>
  );
});

const wingOf = forMetal((metal) => function Wing() {
  const [, , dark, , , light] = RAMPS[metal];
  return (
    <>
      <Shape d="M-6 22C-8 0 4 -30 50 -44C48 -34 46 -30 40 -24C50 -24 52 -22 52 -20C48 -10 42 -6 34 -4C42 -2 42 0 40 2C32 12 24 14 16 14C18 18 18 20 16 22C8 28 0 28 -6 22Z" fill={light!} width={4.4}>
        <path d="M-10 30C-8 12 4 2 18 -6C10 6 6 16 8 30Z" fill={dark} />
      </Shape>
      <Ink width={3} strokes={[[40, -24, 24, -18, 14, -8], [34, -4, 22, -2, 12, 4]]} />
    </>
  );
});

const Spark = () => <path d="M0 -17C1.5 -4 4 -1.5 17 0C4 1.5 1.5 4 0 17C-1.5 4 -4 1.5 -17 0C-4 -1.5 -1.5 -4 0 -17Z" fill="#fff" stroke={INK} strokeWidth="2" />;

/** Rays behind the item, 100 units long. */
const Rays = ({ fill }: { fill: string }) => (
  <path
    d={Array.from({ length: 12 }, (_, index) => {
      const [from, to] = [index * Math.PI / 6 - 0.13, index * Math.PI / 6 + 0.13].map((angle) => `${Math.round(Math.cos(angle) * 112)} ${Math.round(Math.sin(angle) * 92)}`);
      return `M0 0L${from}L${to}Z`;
    }).join("")}
    fill={fill}
    opacity=".75"
  />
);

const GoldenRays = () => <Rays fill="#ffe98a" />;
const IcyRays = () => <Rays fill="#c9f4ff" />;

/** For legendary items only: a burst of gold on a medallion. */
const Glory = () => (
  <>
    <ellipse rx="110" ry="90" fill="#b3261e" stroke="#ffc81e" strokeWidth="5" />
    <Rays fill="#ffc81e" />
    <ellipse rx="66" ry="54" fill="#fff6c9" opacity=".8" />
    {[[-84, -30, 1], [84, 30, 1], [-62, 58, 0.8], [62, -58, 0.8]].map(([x, y, scale]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}><Star fill="#fff" /></g>
    ))}
  </>
);

const Sky = () => (
  <>
    <ellipse rx="108" ry="88" fill="#1c0f52" />
    <path d="M-100 20C-60 -50 0 -10 40 -44C70 -66 96 -50 100 -24C80 -30 60 6 20 14C-20 24 -50 10 -88 48Z" fill="#7a22d0" opacity=".7" />
    {[[-78, -34, 1], [70, 48, 1.1], [-52, 60, 0.7], [30, -68, 0.8], [88, 6, 0.6], [-16, -74, 0.5]].map(([x, y, scale]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}><Star fill="#fff6a8" /></g>
    ))}
  </>
);

const Fly = () => (
  <>
    <ellipse cx="-6" cy="-7" rx="7" ry="4.4" fill="#e8f4fa" stroke={INK} strokeWidth="2" transform="rotate(35 -6 -7)" />
    <ellipse cx="6" cy="-7" rx="7" ry="4.4" fill="#e8f4fa" stroke={INK} strokeWidth="2" transform="rotate(-35 6 -7)" />
    <ellipse rx="6" ry="5" fill={INK} />
    <Line d="M-12 8C-18 14 -10 18 -16 24" width={2} />
  </>
);

/** Where the two halves of a pair go, as SVG transforms. */
export type Pair = readonly [left: string, right: string];

/** An item or a food in its finish. What a strong one wears is added to what the one before wore. With `pair`, the right half stands before the left one. */
export function Finished({ finish, slot, pair, children }: { finish: FoodFinish; slot: Slot | "food"; pair?: Pair | undefined; children: ReactNode }) {
  const id = useId();
  const { middle, rivets, gems, crowns, wings, sparks, flies } = PLACES[slot];
  const rank = finish in RAMPS ? Object.keys(RAMPS).indexOf(finish) : -1;
  const metal = rank >= 0 ? finish as Metal : null;
  const glorious = finish === "legendary";
  /** What is added is made of it. */
  const made = glorious ? "gold" : metal;
  const Wing = made && (glorious || rank >= 3) ? wingOf(made) : null;
  const [x, y, scale] = wings;
  const Behind = { shiny: GoldenRays, gold: GoldenRays, diamond: IcyRays, space: Sky, legendary: Glory }[finish as string];
  const item = finish === "grimy" || metal ? <g filter={`url(#${id})`}>{children}</g> : children;

  /** What is drawn on one side: -1 on the left, 1 on the right, 0 in the middle. Everything without a side. */
  const added = (side?: number) => {
    const here = (places: readonly Place[]) => (side === undefined ? places : places.filter(([x]) => Math.sign(x) === side));
    return (
      <>
        {metal && at(here(rivets), rivetOf(metal))}
        {metal && rank >= 1 && at(here(gems), gemOf(metal))}
        {made && (glorious || rank >= 2) && at(here(crowns), crownOf(made))}
        {finish === "grimy" && at(here(flies), Fly)}
        {finish === "shiny" || glorious ? at(here(sparks), Spark) : rank >= 1 && at(here(sparks.slice(0, rank)), Spark)}
      </>
    );
  };
  const wing = (side: number) => Wing && <Group key={side} x={side * x} y={y} scale={scale} flip={side < 0}><Wing /></Group>;
  return (
    <>
      <defs>
        {finish === "grimy" && <DirtFilter id={id} />}
        {metal && <MetalFilter id={id} metal={metal} />}
        {pair && [-1, 1].map((side) => <clipPath key={side} id={`${id}${side}`}><rect x={side < 0 ? -400 : 0} y="-400" width="400" height="800" /></clipPath>)}
      </defs>
      {Behind && at([middle], Behind)}
      {pair ? (
        <>
          {[-1, 1].map((side) => (
            <g key={side} transform={pair[side < 0 ? 0 : 1]}>
              {wing(side)}
              <g clipPath={`url(#${id}${side})`}>{item}</g>
              {added(side)}
            </g>
          ))}
          {added(0)}
        </>
      ) : (
        <>
          {[1, -1].map(wing)}
          {item}
          {added()}
        </>
      )}
    </>
  );
}
