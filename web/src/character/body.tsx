/** Small body under the big head, neck at 0,0 and soles near 276. Each gear slot has its own layer. */
import { createContext, useContext, type ReactNode } from "react";
import type { Outfit, Slot } from "../../../server/src/game/gear.ts";
import { Gear } from "./gear/Gear.tsx";
import { Group, INK, Ink, Shape, usePaint, type Stroke } from "./ink.tsx";
import { Pattern, type Kit } from "./kit.tsx";
import { ShirtNumber } from "./number.tsx";

/** One gear slot: the worn item, otherwise what every player starts with. */
export const Layer = ({ slot, outfit, children }: { slot: Slot; outfit: Outfit; children?: ReactNode }) => (
  <g data-layer={slot}><Gear slot={slot} item={outfit[slot]} otherwise={children} /></g>
);

/** What the hands hold, drawn around the palm. Only for a body whose limbs move. */
export interface Held {
  left?: ReactNode;
  right?: ReactNode;
}

/** One angle for the left side of the screen, one for the right. Positive goes outwards, on both sides. */
type Angles = readonly [left: number, right: number];

/** How someone stands in a still picture. */
export interface Pose {
  /** Around the shoulders: at 90 degrees an arm is level. */
  arms?: Angles;
  /** Negative brings the hands back to the body. */
  elbows?: Angles;
  /** Around the hips. */
  legs?: Angles;
  /** The gloves of a goalkeeper, in this colour. */
  mitts?: string;
  /** Between the body and the hands, in the coordinates of the body. */
  hugged?: ReactNode;
}

/** Given: every arm and leg gets a class of its own, to move around the shoulder or the hip, unless a pose holds them. */
export const LimbsContext = createContext<Held & { pose?: Pose } | null>(null);

const JOINTS = { arm: [-62, 32], leg: [-34, 186] } as const;

const turn = (angles: Angles | undefined, right: boolean, [x, y]: readonly [number, number]) => `rotate(${angles?.[right ? 1 : 0] ?? 0} ${x} ${y})`;

/** One side, then its mirror. `limb`: what it is a part of. Turning a limb by a positive angle takes it outwards, on both sides. */
export function Both({ limb, children }: { limb?: keyof typeof JOINTS; children: (right: boolean) => ReactNode }) {
  const limbs = useContext(LimbsContext);
  const moving = limbs !== null && limb;
  return [false, true].map((right) => {
    const drawn = children(right);
    if (!moving) return <Group key={String(right)} flip={right}>{drawn}</Group>;
    if (limbs.pose) return <Group key={String(right)} flip={right}><g transform={turn(limbs.pose[`${moving}s`], right, JOINTS[moving])}>{drawn}</g></Group>;
    const [x, y] = JOINTS[moving];
    return (
      <Group key={String(right)} flip={right}>
        <g transform={`translate(${x} ${y})`}><g className={`${moving} ${right ? "right" : "left"}`}><g transform={`translate(${-x} ${-y})`}>{drawn}</g></g></g>
      </Group>
    );
  });
}

/** Given: somebody washes the kit of everyone in there. */
export const WashedContext = createContext(false);

function Mud({ spots }: { spots: readonly (readonly [x: number, y: number, size: number])[] }) {
  if (useContext(WashedContext)) return null;
  return spots.map(([x, y, size]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={size} ry={size * 0.7} fill="#6b4320" opacity=".75" />);
}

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

/** From the elbow to the fingers. Without a pose, arms are straight. */
function Forearm({ right, children }: { right: boolean; children: ReactNode }) {
  const pose = useContext(LimbsContext)?.pose;
  return pose ? <g transform={turn(pose.elbows, right, [-76, 84])}>{children}</g> : children;
}

const ARM_HAIRS: readonly Stroke[] = [[-86, 108, -89, 112, -88, 116], [-80, 120, -83, 124, -82, 128], [-84, 132, -87, 136, -86, 140]];

function Arms() {
  const paint = usePaint();
  return (
    <Both limb="arm">
      {(right) => (
        <Forearm right={right}>
          <Shape
            d="M-88 70C-96 100 -98 126 -94 152L-74 152C-70 126 -64 104 -62 78Z"
            fill={paint("skin")}
            shade={right ? "M-130 70L-88 70C-94 110 -94 130 -86 160L-130 160Z" : "M-76 70C-80 110 -84 130 -76 160L-50 160L-50 70Z"}
          />
          <Ink width={2.2} strokes={ARM_HAIRS} />
        </Forearm>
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
        <Forearm right={right}>
          {held && <Group x={-83} y={176} flip={right}>{right ? held.right : held.left}</Group>}
          <Group x={-83} y={168} rotate={6}>
            <Shape d="M-9 -18L10 -18C18 -6 18 12 10 24C2 32 -12 28 -14 18C-22 14 -18 -2 -13 -6Z" fill={paint("skin")} width={4.4} />
            <Ink width={3.4} strokes={[[-5, 26, -8, 14, -4, 6], [3, 26, 2, 16, 4, 8]]} />
            {held?.pose?.mitts && (
              <Shape
                d="M-15 -26H15L16 -10C26 -14 32 -2 24 8C26 24 20 34 10 36C0 42 -14 38 -19 28C-26 16 -22 0 -16 -8Z"
                fill={held.pose.mitts} shade="M6 -30H40V46H2Z" width={4.4}
              ><path d="M-20 -30H20V-16H-20Z" fill="#fff" /></Shape>
            )}
          </Group>
        </Forearm>
      )}
    </Both>
  );
}

function Shirt({ trim, pattern, number }: Partial<Kit>) {
  const paint = usePaint();
  const posed = useContext(LimbsContext)?.pose;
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
      {/* Bent, they come in front of the body. */}
      {posed && <Arms />}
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
      {number !== undefined && <ShirtNumber number={number} />}
      <Ink strokes={[[-60, 132, -46, 122, -34, 134], [58, 120, 42, 112, 34, 126]]} />
    </>
  );
}

/** Everything under the neck. Empty slots show the plain football kit. */
export function Body({ outfit, shirt }: { outfit: Outfit; shirt?: Kit | undefined }) {
  const pose = useContext(LimbsContext)?.pose;
  return (
    <>
      <Legs />
      <Layer slot="socks" outfit={outfit}><Socks /></Layer>
      <Layer slot="boots" outfit={outfit}><Boots /></Layer>
      <Layer slot="shorts" outfit={outfit}><Shorts /></Layer>
      {!pose && <Arms />}
      <Layer slot="shirt" outfit={outfit}><Shirt {...shirt} /></Layer>
      <Layer slot="accessory" outfit={outfit} />
      {pose?.hugged}
      <Hands />
      <Layer slot="gloves" outfit={outfit} />
    </>
  );
}
