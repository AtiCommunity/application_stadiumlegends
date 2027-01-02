/** Small body under the big head, neck at 0,0 and soles near 276. Each gear slot has its own layer. */
import { createContext, useContext, type ReactNode } from "react";
import type { Outfit, Slot } from "../../../server/src/game/gear.ts";
import { Gear } from "./gear/Gear.tsx";
import { Group, INK, Ink, Shape, usePaint, type Stroke } from "./ink.tsx";
import { Pattern, type Kit } from "./kit.tsx";

/** One gear slot: the worn item, otherwise what every player starts with. */
export const Layer = ({ slot, outfit, children }: { slot: Slot; outfit: Outfit; children?: ReactNode }) => (
  <g data-layer={slot}><Gear slot={slot} item={outfit[slot]} otherwise={children} /></g>
);

/** What the hands hold, drawn around the palm. Only for a body whose limbs move. */
export interface Held {
  left?: ReactNode;
  right?: ReactNode;
}

/** Given: every arm and leg gets a class of its own, to move around the shoulder or the hip. */
export const LimbsContext = createContext<Held | null>(null);

const JOINTS = { arm: [-62, 32], leg: [-34, 186] } as const;

/** One side, then its mirror. `limb`: what it is a part of. Turning a limb by a positive angle takes it outwards, on both sides. */
export function Both({ limb, children }: { limb?: keyof typeof JOINTS; children: (right: boolean) => ReactNode }) {
  const moving = useContext(LimbsContext) !== null && limb;
  return [false, true].map((right) => {
    const drawn = children(right);
    if (!moving) return <Group key={String(right)} flip={right}>{drawn}</Group>;
    const [x, y] = JOINTS[moving];
    return (
      <Group key={String(right)} flip={right}>
        <g transform={`translate(${x} ${y})`}><g className={`${moving} ${right ? "right" : "left"}`}><g transform={`translate(${-x} ${-y})`}>{drawn}</g></g></g>
      </Group>
    );
  });
}

const Mud = ({ spots }: { spots: readonly (readonly [x: number, y: number, size: number])[] }) =>
  spots.map(([x, y, size]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={size} ry={size * 0.7} fill="#6b4320" opacity=".75" />);

function Legs() {
  const paint = usePaint();
  return (
    <Both limb="leg">
      {(right) => (
        <>
          <Shape
            d="M-52 196C-56 215 -52 221 -50 229C-58 240 -54 246 -48 258L-26 258C-24 240 -22 240 -24 229C-20 210 -18 205 -16 196Z"
            fill={paint("skin")}
            shade={right ? "M-60 196L-44 196L-42 260L-64 260Z M-60 196L-10 196L-10 214L-60 212Z" : "M-32 196L-10 196L-10 260L-34 260Z M-60 196L-10 196L-10 214L-60 212Z"}
          />
          <Ink strokes={[[-46, 226, -38, 235, -28, 225]]} />
        </>
      )}
    </Both>
  );
}

function Socks() {
  const paint = usePaint();
  return (
    <Both limb="leg">
      {(right) => (
        <>
          <Shape
            d="M-58 238C-46 231 -32 231 -20 238C-20 246 -24 250 -24 262L-50 262C-52 250 -60 246 -58 238Z"
            fill={paint("white")}
            shade={right ? "M-64 230L-48 230L-46 266L-64 266Z" : "M-32 230L-14 230L-14 266L-34 266Z"}
            width={4.4}
          />
          <Ink width={3.4} strokes={[[-56, 245, -40, 242, -21, 245]]} />
        </>
      )}
    </Both>
  );
}

function Boots() {
  return (
    <Both limb="leg">
      {() => (
        <Group x={-38} y={270}>
          {[-34, -16, 6].map((x) => <path key={x} d={`M${x} 12l7 0l-1.5 9l-4 0Z`} fill={INK} />)}
          <Shape
            d="M-12 -22L13 -22C18 -12 16 0 16 14L-44 14C-48 2 -40 -6 -28 -8C-20 -10 -14 -14 -12 -22Z"
            fill="#4a4356"
            shade="M-50 4L20 4L20 20L-50 20Z M4 -24L20 -24L20 16L8 16Z"
            light="M-38 0C-34 -6 -26 -6 -20 -8L-22 -2Z"
            width={4.4}
          >
            <Mud spots={[[-34, 10, 8], [0, 12, 7]]} />
          </Shape>
          <Ink width={3} color="#fff" strokes={[[-20, -10, -16, -6, -10, -4], [-14, -15, -10, -10, -4, -10]]} />
        </Group>
      )}
    </Both>
  );
}

function Shorts() {
  const paint = usePaint();
  return (
    <>
      <Shape
        d="M-62 138C-30 150 30 150 62 138L72 206C50 216 26 214 10 208L0 180L-10 208C-26 214 -50 216 -72 206Z"
        fill={paint("white")}
        shade="M36 130C40 170 26 190 30 220L80 220L80 130Z M-10 210L0 178L-4 160L-22 212Z"
      >
        <Mud spots={[[-50, 196, 8], [-40, 188, 4], [44, 200, 6]]} />
      </Shape>
      <Ink strokes={[[0, 180, -3, 164, 0, 150], [-40, 150, -38, 164, -46, 176], [40, 150, 38, 164, 46, 176]]} />
    </>
  );
}

const ARM_HAIRS: readonly Stroke[] = [[-86, 108, -89, 112, -88, 116], [-80, 120, -83, 124, -82, 128], [-84, 132, -87, 136, -86, 140]];

function Arms() {
  const paint = usePaint();
  return (
    <Both limb="arm">
      {(right) => (
        <>
          <Shape
            d="M-88 70C-96 100 -98 126 -94 152L-74 152C-70 126 -64 104 -62 78Z"
            fill={paint("skin")}
            shade={right ? "M-130 70L-88 70C-94 110 -94 130 -86 160L-130 160Z" : "M-76 70C-80 110 -84 130 -76 160L-50 160L-50 70Z"}
          />
          <Ink width={2.2} strokes={ARM_HAIRS} />
        </>
      )}
    </Both>
  );
}

function Hands() {
  const paint = usePaint();
  const held = useContext(LimbsContext);
  return (
    <Both limb="arm">
      {(right) => (
        <>
          {held && <Group x={-83} y={176} flip={right}>{right ? held.right : held.left}</Group>}
          <Group x={-83} y={168} rotate={6}>
            <Shape d="M-9 -18L10 -18C18 -6 18 12 10 24C2 32 -12 28 -14 18C-22 14 -18 -2 -13 -6Z" fill={paint("skin")} width={4.4} />
            <Ink width={3.4} strokes={[[-5, 26, -8, 14, -4, 6], [3, 26, 2, 16, 4, 8]]} />
          </Group>
        </>
      )}
    </Both>
  );
}

// Drawn rather than written: every device shows the same number.
const THIRTEEN = "M-27 64L-15 55L-15 97M5 56L29 56L16 72C34 70 34 97 15 97C9 97 5 95 2 91";

function Shirt({ trim, pattern }: Partial<Kit>) {
  const paint = usePaint();
  return (
    <>
      <Shape
        d="M-54 14C-34 6 -22 2 -20 -10C-8 4 8 4 20 -10C22 2 34 6 54 14C62 50 58 96 64 146C40 158 -40 158 -64 146C-58 96 -62 50 -54 14Z"
        fill={paint("shirt")}
        shade="M30 0C44 50 20 100 34 160L80 160L80 0Z"
        light="M-46 20C-50 50 -48 80 -50 110L-40 110C-40 80 -38 50 -34 18Z"
        lightOpacity={0.22}
      >
        <Pattern pattern={pattern} trim={trim} />
        <Mud spots={[[-30, 120, 9], [-20, 128, 5], [34, 58, 6]]} />
      </Shape>
      <Both limb="arm">
        {(right) => (
          <>
            <Shape
              d="M-52 12C-82 18 -94 46 -98 78C-84 88 -66 92 -52 86C-52 66 -46 50 -44 40Z"
              fill={paint("shirt")}
              shade={right ? "M-104 10L-70 10C-86 40 -90 70 -86 96L-104 96Z" : "M-64 10C-76 50 -76 70 -72 96L-40 96L-40 10Z"}
            />
            <Ink strokes={[[-62, 30, -66, 48, -60, 62]]} />
          </>
        )}
      </Both>
      <Shape d="M-22 -12C-10 8 10 8 22 -12L28 -4C14 18 -14 18 -28 -4Z" fill={trim?.[0] ?? "#ffd23f"} width={3.6} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={THIRTEEN} stroke={INK} strokeWidth="21" />
        <path d={THIRTEEN} stroke="#fff" strokeWidth="11" />
      </g>
      <Ink strokes={[[-60, 132, -46, 122, -34, 134], [58, 120, 42, 112, 34, 126]]} />
    </>
  );
}

/** Everything under the neck. Empty slots show the plain football kit. */
export function Body({ outfit, shirt }: { outfit: Outfit; shirt?: Kit | undefined }) {
  return (
    <>
      <Legs />
      <Layer slot="socks" outfit={outfit}><Socks /></Layer>
      <Layer slot="boots" outfit={outfit}><Boots /></Layer>
      <Layer slot="shorts" outfit={outfit}><Shorts /></Layer>
      <Arms />
      <Layer slot="shirt" outfit={outfit}><Shirt {...shirt} /></Layer>
      <Layer slot="accessory" outfit={outfit} />
      <Hands />
      <Layer slot="gloves" outfit={outfit} />
    </>
  );
}
