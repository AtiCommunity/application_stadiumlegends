/** Skull, ears and neck. The head is drawn around 0,0: skull top near -125, chin near 130. */
import { Group, Ink, Shape, usePaint } from "./ink.tsx";

const SKULLS = [
  // Long jaw.
  "M-76 -62C-80 -132 80 -132 76 -62C80 -26 72 6 74 42C76 74 58 92 46 112C34 130 -32 132 -46 112C-60 92 -78 76 -74 42C-72 6 -80 -26 -76 -62Z",
  // Round.
  "M-82 -40C-84 -132 84 -132 82 -40C92 10 94 62 70 96C44 130 -44 130 -70 96C-94 62 -92 10 -82 -40Z",
  // Square.
  "M-80 -70C-80 -130 80 -130 80 -70L80 62C80 98 66 114 50 124C30 131 -30 131 -50 124C-66 114 -80 98 -80 62Z",
  // Wide forehead, pointed chin.
  "M-84 -60C-84 -138 84 -138 84 -60C84 0 70 50 44 98C24 136 -24 136 -44 98C-70 50 -84 0 -84 -60Z",
  // Heavy cheeks.
  "M-72 -70C-72 -130 72 -130 72 -70C70 -30 82 0 94 48C104 104 52 134 0 132C-52 134 -104 104 -94 48C-82 0 -70 -30 -72 -70Z",
  // Endless chin.
  "M-74 -60C-78 -130 78 -130 74 -60C78 0 72 44 58 78C48 98 44 116 38 132C26 148 -26 148 -38 132C-44 116 -48 98 -58 78C-72 44 -78 0 -74 -60Z",
];

export function Skull({ head }: { head: number }) {
  const paint = usePaint();
  return (
    <>
      <Shape
        d={SKULLS[head]!}
        fill={paint("skin")}
        shade="M84 -90C44 -60 62 -14 50 22C64 58 34 84 30 150L110 150L110 -90Z"
        light="M-70 -70C-60 -104 -30 -112 -14 -110C-44 -92 -56 -70 -60 -44Z"
        lightOpacity={0.3}
      />
      <Ink width={3} strokes={[[-44, -88, -4, -100, 42, -88], [-34, -76, 0, -85, 34, -77]]} />
      <Ink strokes={[[-56, 38, -44, 54, -50, 82], [56, 38, 46, 54, 52, 82], [0, 106, -5, 115, 1, 124]]} />
      <Ink width={3.4} strokes={[[-20, 100, 0, 94, 20, 100]]} />
    </>
  );
}

const EARS = [
  { d: "M-68 -22C-92 -46 -112 -26 -106 2C-102 28 -84 40 -66 30Z", folds: [[-98, -12, -88, -24, -78, -8], [-92, 8, -80, -6, -78, 18]] },
  // Lobes down to the collar.
  { d: "M-68 -22C-86 -50 -108 -36 -104 -8C-100 14 -112 30 -112 54C-112 78 -84 80 -80 58C-78 46 -74 40 -66 34Z", folds: [[-96, -18, -88, -32, -78, -12], [-98, 50, -96, 62, -88, 60]] },
  // Barely there.
  { d: "M-68 -8C-82 -22 -96 -12 -93 4C-90 18 -80 24 -66 18Z", folds: [[-88, 0, -82, -8, -76, 4]] },
  // Pointed.
  { d: "M-66 -12C-84 -40 -112 -66 -128 -66C-122 -30 -108 24 -66 30Z", folds: [[-114, -50, -92, -34, -80, -6], [-96, -6, -84, -4, -78, 18]] },
] as const;

export function Ears({ ears }: { ears: number }) {
  const paint = usePaint();
  const { d, folds } = EARS[ears]!;
  return [false, true].map((right) => (
    <Group key={String(right)} flip={right}>
      <Shape d={d} fill={paint("skin")} {...(right ? { shade: "M-150 -80L-60 -80L-60 60L-150 60Z" } : {})} />
      <Ink strokes={folds} />
    </Group>
  ));
}

export function Neck() {
  const paint = usePaint();
  return (
    <>
      <Shape
        d="M-24 -46L-22 -4C-10 10 10 10 22 -4L24 -46Z"
        fill={paint("skin")}
        shade="M-30 -50L30 -50L30 20L10 20L8 -14C0 -10 -14 -12 -30 -26Z"
      />
      <Ink width={3} strokes={[[-8, -18, -12, -8, -10, 2]]} />
    </>
  );
}
