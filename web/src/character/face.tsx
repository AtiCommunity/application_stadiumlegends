/** Eyes, nose, mouth and facial hair, on the head's coordinates. */
import type { ReactNode } from "react";
import { useId } from "react";
import { Group, INK, Ink, Shape, usePaint, type Stroke } from "./ink.tsx";
import { SKIN_TONES } from "./palette.ts";

interface Eye {
  radius: number;
  /** Height of the upper lid, at the outer then the inner corner. */
  lid: readonly [outer: number, inner: number];
  /** Centre of the pupil, seen from the eye's own centre; the inner side is positive. */
  look: readonly [x: number, y: number];
  brow: string;
}

const CALM_BROW = "M-68 -52C-56 -72 -32 -74 -12 -62C-28 -60 -48 -56 -68 -52Z";
const BUSHY_BROW = "M-72 -50C-70 -74 -28 -84 -8 -60C-14 -52 -24 -56 -32 -52C-44 -56 -60 -46 -72 -50Z";
const ANGRY_BROW = "M-70 -74C-50 -76 -24 -64 -6 -46C-14 -42 -24 -46 -34 -50C-48 -56 -62 -62 -70 -74Z";
const RAISED_BROW = "M-66 -72C-54 -94 -28 -94 -12 -78C-28 -82 -48 -80 -66 -72Z";

// The left eye, then the right one; the right one is drawn as a mirror.
const EYES: readonly { iris: string; pair: readonly [Eye, Eye]; lashes?: boolean }[] = [
  // Heard it all before.
  { iris: "#3f8f5a", pair: [
    { radius: 23, lid: [-34, -34], look: [7, 6], brow: CALM_BROW },
    { radius: 25, lid: [-35, -35], look: [6, 6], brow: CALM_BROW },
  ] },
  // Wide awake, with lashes.
  { iris: "#3b7fd0", lashes: true, pair: [
    { radius: 25, lid: [-46, -46], look: [3, 2], brow: RAISED_BROW },
    { radius: 25, lid: [-46, -46], look: [-3, 2], brow: RAISED_BROW },
  ] },
  // Up too late.
  { iris: "#7a5230", pair: [
    { radius: 24, lid: [-22, -25], look: [2, 10], brow: RAISED_BROW },
    { radius: 24, lid: [-22, -25], look: [-2, 10], brow: CALM_BROW },
  ] },
  // The referee is wrong.
  { iris: "#8a4b1e", pair: [
    { radius: 22, lid: [-48, -28], look: [6, 4], brow: ANGRY_BROW },
    { radius: 22, lid: [-48, -28], look: [6, 4], brow: ANGRY_BROW },
  ] },
  // Watching both wings at once.
  { iris: "#4a9a8a", pair: [
    { radius: 27, lid: [-50, -50], look: [14, 6], brow: RAISED_BROW },
    { radius: 20, lid: [-42, -42], look: [9, -5], brow: BUSHY_BROW },
  ] },
  // Small and suspicious.
  { iris: "#55606e", pair: [
    { radius: 14, lid: [-34, -32], look: [3, 3], brow: BUSHY_BROW },
    { radius: 14, lid: [-34, -32], look: [-3, 3], brow: BUSHY_BROW },
  ] },
];

const EYE_X = -40;
const EYE_Y = -28;

function OneEye({ eye, iris, lid, lashes }: { eye: Eye; iris: string; lid: string; lashes: boolean }) {
  const clip = useId();
  const paint = usePaint();
  const { radius: r } = eye;
  const [outer, inner] = eye.lid;
  const left = EYE_X - r - 4;
  const right = EYE_X + r + 4;
  const edge = `M${left} ${outer}Q${EYE_X} ${(outer + inner) / 2 - 9} ${right} ${inner}`;
  const x = EYE_X + eye.look[0];
  const y = EYE_Y + eye.look[1];
  const size = Math.min(9.5, r * 0.5);
  return (
    <>
      <Ink width={3.4} strokes={[[left, EYE_Y + 14, EYE_X, EYE_Y + r + 16, right, EYE_Y + 12]]} />
      <Ink width={2.4} strokes={[[left + 6, EYE_Y + r, EYE_X, EYE_Y + r + 20, right - 8, EYE_Y + r - 2]]} />
      <clipPath id={clip}>
        <circle cx={EYE_X} cy={EYE_Y} r={r} />
      </clipPath>
      <circle cx={EYE_X} cy={EYE_Y} r={r} fill="#fffdf2" />
      <g clipPath={`url(#${clip})`}>
        <circle cx={x} cy={y} r={size} fill={iris} />
        <circle cx={x} cy={y} r={size * 0.55} fill={INK} />
        <circle cx={x - 3} cy={y - 4} r={size * 0.28} fill="#fff" />
        <path d={`${edge}L${right} -90L${left} -90Z`} fill={lid} />
        <path d={edge} fill="none" stroke={INK} strokeWidth="5" />
      </g>
      <circle cx={EYE_X} cy={EYE_Y} r={r} fill="none" stroke={INK} strokeWidth="3.8" />
      {lashes && (
        <Ink
          width={4}
          strokes={[
            [EYE_X - 22, -42, EYE_X - 32, -48, EYE_X - 36, -58],
            [EYE_X - 14, -50, EYE_X - 20, -58, EYE_X - 21, -67],
            [EYE_X - 2, -53, EYE_X - 4, -62, EYE_X - 2, -70],
          ]}
        />
      )}
      <Shape d={eye.brow} fill={paint("hair")} width={3.4} />
    </>
  );
}

export function Eyes({ eyes, skin }: { eyes: number; skin: number }) {
  const { iris, pair, lashes = false } = EYES[eyes]!;
  return pair.map((eye, index) => (
    <Group key={index} flip={index === 1}>
      <OneEye eye={eye} iris={iris} lid={SKIN_TONES[skin]!.lid} lashes={lashes} />
    </Group>
  ));
}

const PLASTER = (
  <Group x={1} y={-4} rotate={-14}>
    <Shape d="M-22 -7C-25 -2 -25 3 -22 8L22 8C25 3 25 -2 22 -7Z" fill="#ffe9c9" width={3.4} shade="M8 -12L30 -12L30 12L10 12Z" />
    <path d="M-8 -6V7M8 -6V7" stroke={INK} strokeWidth="1.6" opacity=".5" />
  </Group>
);

const NOSES: readonly { d: string; shade: string; light: string; strokes: readonly Stroke[]; extra?: ReactNode }[] = [
  // Drooping bulb.
  {
    d: "M-12 -30C-14 -10 -24 0 -32 12C-44 32 -24 48 -12 42C-4 52 14 52 20 42C36 46 46 28 32 10C24 -2 16 -12 14 -30C6 -36 -6 -36 -12 -30Z",
    shade: "M16 -40C12 0 34 20 8 54L50 54L50 -40Z",
    light: "M-20 14C-16 4 -6 4 -6 12C-8 20 -20 22 -20 14Z",
    strokes: [[-22, 38, -16, 26, -8, 38], [10, 38, 18, 26, 26, 37], [-9, -22, 0, -26, 10, -21]],
  },
  // Hooked, seen from the side.
  {
    d: "M-10 -32C-14 -14 -40 -8 -46 16C-50 34 -40 54 -28 54C-24 46 -16 42 -8 42C2 50 22 46 24 32C24 14 14 -8 12 -32C6 -38 -4 -38 -10 -32Z",
    shade: "M4 -40C-4 0 -30 20 -28 60L50 60L50 -40Z",
    light: "M-34 6C-28 -4 -20 -4 -20 2C-24 10 -34 14 -34 6Z",
    strokes: [[-14, 40, -6, 26, 4, 36], [-34, -2, -22, -8, -16, -2]],
  },
  // Turned up, nostrils in the wind.
  {
    d: "M-10 -14C-18 0 -32 6 -32 24C-32 42 -12 46 0 46C12 46 32 42 32 24C32 6 18 0 10 -14C4 -20 -4 -20 -10 -14Z",
    shade: "M14 -24C10 4 24 30 4 50L50 50L50 -24Z",
    light: "M-16 8C-12 0 -2 0 -2 6C-6 12 -16 14 -16 8Z",
    strokes: [[-20, 30, -12, 12, -4, 30], [-19, 27, -12, 40, -5, 28], [5, 30, 12, 12, 21, 30], [6, 28, 13, 40, 20, 27]],
  },
  // Broken twice, proud of it.
  {
    d: "M-14 -32C-8 -18 4 -12 0 -2C-10 6 -32 10 -32 26C-30 44 -16 42 -8 40C0 50 12 48 18 40C34 42 38 26 32 14C28 4 20 2 18 -6C16 -16 10 -22 10 -32C4 -37 -8 -37 -14 -32Z",
    shade: "M6 -40C14 -16 30 4 10 52L54 52L54 -40Z",
    light: "M-22 18C-18 10 -8 12 -8 17C-12 22 -22 24 -22 18Z",
    strokes: [[-22, 36, -16, 24, -7, 35], [11, 35, 19, 23, 26, 34]],
    extra: PLASTER,
  },
  // A weather vane.
  {
    d: "M-9 -32C-12 -10 -22 8 -24 24C-16 30 -12 34 -8 46C-4 62 8 62 11 46C14 34 20 30 26 24C22 8 14 -10 11 -32C6 -38 -4 -38 -9 -32Z",
    shade: "M8 -40C8 0 14 30 2 64L40 64L40 -40Z",
    light: "M-10 4C-8 -6 0 -6 0 2C0 14 -12 16 -10 4Z",
    strokes: [[-18, 26, -12, 20, -7, 30], [9, 30, 14, 20, 20, 26]],
  },
  // A small one, by mistake.
  {
    d: "M-8 6C-16 10 -18 24 -8 28C-2 32 6 32 10 28C20 24 18 10 9 6C4 2 -4 2 -8 6Z",
    shade: "M8 0C6 14 12 24 2 34L30 34L30 0Z",
    light: "M-9 13C-6 8 0 8 0 12C-2 16 -9 18 -9 13Z",
    strokes: [[-7, 27, -4, 22, 0, 28], [3, 28, 6, 22, 10, 27]],
  },
];

export function Nose({ nose }: { nose: number }) {
  const paint = usePaint();
  const { d, shade, light, strokes, extra } = NOSES[nose]!;
  return (
    <Group scale={1.14}>
      <Shape d={d} fill={paint("nose")} shade={shade} light={light} lightOpacity={0.6} width={4.4} />
      <Ink strokes={strokes} />
      {extra}
    </Group>
  );
}

const LIPS = "#5d0f1a";
const TEETH = "#fffbe6";
const TONGUE = "#d6455a";

const mouths = (lips: string): readonly ReactNode[] => [
  // Ninety minutes on the bench.
  <>
    <Ink width={6} strokes={[[-30, 76, 0, 67, 30, 78]]} />
    <Ink strokes={[[-14, 86, 0, 92, 14, 87]]} />
  </>,
  // Golden tooth, one missing.
  <>
    <Shape d="M-38 64C-10 78 24 74 46 54C46 86 20 98 0 96C-22 96 -38 84 -38 64Z" fill={LIPS} width={4}>
      <path d="M-40 60C-10 78 24 74 48 50L48 62C24 86 -10 88 -40 72Z" fill={TEETH} />
      <path d="M8 64L20 64L20 84L8 84Z" fill="#ffc72e" />
      <path d="M-22 64L-10 68L-10 88L-22 84Z" fill={LIPS} />
      <path d="M-20 100C-10 86 20 86 26 100Z" fill={TONGUE} />
    </Shape>
    <Ink width={2.5} strokes={[[8, 70, 9, 78, 8, 84], [20, 68, 21, 76, 20, 82]]} />
  </>,
  // Could open a bottle.
  <>
    <Ink width={6} strokes={[[-34, 68, 0, 82, 34, 68]]} />
    <Shape d="M-14 74L-13 96C-8 99 -3 98 0 95C4 98 10 98 14 95L14 74Z" fill={TEETH} width={3.6} shade="M6 70L20 70L20 104L6 104Z" />
    <Ink width={2.6} strokes={[[0, 76, 1, 86, 0, 95]]} />
  </>,
  // Ready for the sponsors' photo.
  <>
    <Shape
      d="M-28 76C-18 60 -6 64 0 69C6 64 18 60 28 76C18 94 -18 94 -28 76Z"
      fill={lips}
      width={3.6}
      light="M-12 84C-4 88 6 88 12 83C6 92 -6 92 -12 84Z"
      shade="M-30 76C-10 72 10 72 30 76L30 58L-30 58Z"
    />
    <Ink strokes={[[-28, 76, 0, 71, 28, 76]]} />
  </>,
  // Deep concentration.
  <>
    <Ink width={6} strokes={[[-34, 70, 0, 84, 34, 66]]} />
    <Shape d="M4 78C4 96 10 108 20 106C30 104 30 90 26 74Z" fill={TONGUE} width={3.8} shade="M18 70L34 70L34 110L20 110Z" />
    <Ink width={2.6} strokes={[[15, 80, 17, 88, 18, 97]]} />
  </>,
  // Chews a blade of the home pitch.
  <>
    <Ink width={6} strokes={[[-28, 80, 6, 84, 36, 62]]} />
    <Ink strokes={[[34, 54, 42, 58, 42, 68]]} />
    <path d="M14 78C34 84 56 92 78 86C90 82 88 72 80 76" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <path d="M14 78C34 84 56 92 78 86C90 82 88 72 80 76" fill="none" stroke="#6fd02f" strokeWidth="3" strokeLinecap="round" />
  </>,
];

export function Mouth({ mouth, skin }: { mouth: number; skin: number }) {
  return mouths(SKIN_TONES[skin]!.lips)[mouth]!;
}

const STUBBLE: readonly Stroke[] = [
  [-50, 92], [-40, 104], [-28, 112], [-34, 94], [-16, 118], [18, 118], [30, 110], [42, 100], [34, 94], [50, 88], [-58, 78],
  [58, 76], [-46, 80], [46, 78], [-24, 102], [24, 102], [-6, 112], [8, 112], [-24, 58], [-12, 60], [12, 60], [24, 58],
].map(([x, y]) => [x!, y!, x! + 1, y! + 3, x! + 1, y! + 6]);

const HANDLEBAR = "M0 38C-22 24 -56 32 -76 60C-82 70 -94 70 -98 60C-98 86 -70 90 -50 80C-30 76 -14 72 0 60C14 72 30 76 50 80C70 90 98 84 98 56C92 68 82 68 76 58C56 32 22 24 0 38Z";
const HANDLEBAR_HAIRS: readonly Stroke[] = [
  [-10, 44, -34, 42, -62, 62], [-8, 54, -32, 56, -54, 70], [10, 44, 34, 42, 62, 62], [8, 54, 32, 56, 54, 70],
];
const UNDER_MOUSTACHE = "M-100 74C-50 72 -20 66 0 54C20 66 50 72 100 62L100 110L-100 110Z";

// No choice here draws a small square moustache: it would not make anyone laugh.
export function FacialHair({ facialHair }: { facialHair: number }) {
  const hair = usePaint()("hair");
  switch (facialHair) {
    // Handlebar.
    case 1:
      return (
        <>
          <Shape d={HANDLEBAR} fill={hair} shade={UNDER_MOUSTACHE} light="M-60 46C-44 34 -24 34 -12 42C-28 42 -44 46 -60 46Z" />
          <Ink width={3} strokes={HANDLEBAR_HAIRS} />
        </>
      );
    // Lumberjack beard; the mouth stays visible.
    case 2:
      return (
        <>
          <path
            d="M-88 -4C-76 20 -70 40 -52 50C-34 56 -18 44 0 52C18 44 34 56 52 50C70 40 76 20 88 -4C98 50 96 92 74 118C66 130 58 134 50 146C40 142 32 152 24 162C14 156 4 164 -2 168C-10 158 -20 160 -28 154C-36 146 -48 144 -56 134C-68 128 -74 120 -80 108C-96 84 -98 44 -88 -4ZM-40 64C-46 84 -28 104 0 104C28 104 48 84 42 62C24 54 -22 54 -40 64Z"
            fill={hair}
            fillRule="evenodd"
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <Ink
            width={3.4}
            strokes={[
              [-78, 40, -76, 72, -62, 96], [-58, 64, -56, 92, -42, 116], [-34, 112, -28, 130, -18, 142], [0, 114, 2, 134, 0, 152],
              [34, 112, 30, 128, 22, 142], [58, 62, 58, 92, 44, 116], [78, 38, 78, 72, 64, 96],
            ]}
          />
        </>
      );
    // Goatee and thin moustache.
    case 3:
      return (
        <>
          <Shape d="M-2 46C-16 42 -34 48 -44 64C-30 60 -14 58 0 54C14 58 30 60 44 62C34 48 16 42 -2 46Z" fill={hair} width={4} />
          <Shape
            d="M-22 102C-10 96 10 96 22 102C26 122 14 142 2 160C-12 144 -26 122 -22 102Z"
            fill={hair}
            shade="M6 90L40 90L40 170L0 170C10 140 12 110 6 90Z"
          />
          <Ink width={3} strokes={[[-10, 108, -8, 124, 0, 142], [10, 108, 10, 122, 4, 138]]} />
        </>
      );
    // Walrus: hides the mouth, and possibly lunch.
    case 4:
      return (
        <>
          <Shape
            d="M0 36C-30 24 -58 40 -66 74C-68 88 -60 102 -52 106C-48 98 -44 100 -40 108C-34 98 -28 98 -22 106C-16 94 -8 94 0 102C8 94 16 94 22 106C28 98 34 98 40 108C44 100 48 98 52 106C60 102 68 88 66 74C58 40 30 24 0 36Z"
            fill={hair}
            shade="M0 80C30 90 44 70 40 30L80 30L80 120L-60 120L-60 92C-40 96 -20 90 0 80Z"
            light="M-52 62C-46 44 -26 38 -14 42C-32 46 -44 54 -52 62Z"
          />
          <Ink
            width={3.2}
            strokes={[
              [-10, 46, -36, 58, -46, 92], [-6, 52, -22, 66, -26, 94], [0, 52, -2, 70, 0, 90], [6, 52, 22, 66, 26, 94], [10, 46, 36, 58, 46, 92],
            ]}
          />
        </>
      );
    // Mutton chops.
    case 5:
      return [false, true].map((right) => (
        <Group key={String(right)} flip={right}>
          <Shape
            d="M-80 -30C-66 -26 -62 -10 -64 10C-60 30 -42 40 -34 58C-36 74 -44 78 -42 92C-56 90 -58 100 -66 102C-68 92 -80 92 -84 82C-82 74 -94 66 -94 54C-88 46 -96 34 -92 24C-86 10 -88 -14 -80 -30Z"
            fill={hair}
            {...(right ? { shade: "M-100 -40L-60 -40C-80 20 -64 60 -40 110L-110 110Z" } : {})}
          />
          <Ink width={3.2} strokes={[[-76, -8, -78, 18, -64, 44], [-82, 34, -76, 60, -58, 78], [-64, 50, -58, 62, -48, 70]]} />
        </Group>
      ));
    // Pencil moustache, from another century.
    case 6:
      return (
        <>
          <Shape d="M-3 56C-18 50 -36 54 -54 46C-44 62 -22 64 -3 60Z" fill={hair} width={3.4} />
          <Shape d="M3 56C18 50 36 54 54 46C44 62 22 64 3 60Z" fill={hair} width={3.4} />
        </>
      );
    // Three days without a mirror.
    case 7:
      return (
        <>
          <path
            d="M-66 40C-56 66 -50 88 -40 108C-24 124 24 124 40 108C50 88 56 66 66 40C52 52 30 50 0 50C-30 50 -52 52 -66 40Z"
            fill={hair}
            opacity=".38"
          />
          <Ink width={2.6} strokes={STUBBLE} />
        </>
      );
    // Shaved this morning.
    default:
      return null;
  }
}

