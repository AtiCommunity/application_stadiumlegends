/** The pitch of a club, seen from above the heads, and what closes it far away. Decoration only.
 *
 * Whoever stands on it is `1 / z` times as tall as at the front, `z` being their distance: the sizes and places of the coach, the
 * manager and the objects in `styles.css` follow the same rule, so that the lines pass under their feet. */
import { INK, Shape } from "../character/ink.tsx";
import { Sky, Tufts } from "../character/Scene.tsx";

/** From mud to a lawn mown in stripes, with golden lines. `tufts`: one in so many is left. */
const TURFS = [
  { far: "#94632f", near: "#6e4520", line: null, patches: "#4f3016", stripes: false, tufts: 9 },
  { far: "#a98245", near: "#80602f", line: "#e8d9b0", patches: "#6f9a35", stripes: false, tufts: 3 },
  { far: "#5f9a33", near: "#467a22", line: "#fff", patches: "#9a7a3c", stripes: false, tufts: 2 },
  { far: "#3f9a28", near: "#2c7a1c", line: "#fff", patches: null, stripes: false, tufts: 1 },
  { far: "#3fa52a", near: "#2c841c", line: "#fff", patches: null, stripes: true, tufts: 1 },
  { far: "#35ad2c", near: "#238a1f", line: "#ffcf33", patches: null, stripes: true, tufts: 1 },
] as const;
/** What grows on it, for each look of the stadium. */
const GROWN = [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];

/** The drawing is 800 wide and 460 high, for 46% of the picture. Everything runs to a point above it, in the middle, hidden by the stands. */
const MIDDLE = 400;
const VANISHING = -270;
const FRONT = 460 - VANISHING;
const FAR = -FRONT / VANISHING;
/** From the ground, `x` across at the front scale and `z` away, to the drawing. */
const at = (x: number, z: number) => `${(MIDDLE + x / z).toFixed(1)} ${(VANISHING + FRONT / z).toFixed(1)}`;
const flat = (left: number, right: number, near: number, far: number) => `M${at(left, near)}L${at(left, far)}L${at(right, far)}L${at(right, near)}Z`;

/** The end of the pitch: its line, its sides, and the box before the goal. */
const LINES = [
  flat(-640, 640, 2.44, 2.5),
  flat(-640, -622, 1, 2.5), flat(622, 640, 1, 2.5),
  flat(-345, 345, 1.72, 1.76), flat(-345, -329, 1.72, 2.5), flat(329, 345, 1.72, 2.5),
  flat(-150, 150, 2.14, 2.19), flat(-150, -136, 2.14, 2.5), flat(136, 150, 2.14, 2.5),
].join("");
const STRIPES = Array.from({ length: 9 }, (_, index) => flat(-1275 + index * 300, -1125 + index * 300, 1, FAR)).join("");
const PATCHES = [[-560, 1.9, 120], [60, 2.3, 130], [610, 2, 130], [-230, 1.45, 105], [330, 1.55, 110], [-20, 1.14, 95], [560, 1.2, 100]] as const;

const TREES = [[40, 1], [150, 0.8], [265, 1.1], [420, 0.85], [560, 1], [700, 0.9], [860, 1.05], [1000, 0.85], [1130, 1.1], [1290, 0.9], [1420, 1], [1560, 1.05]] as const;

/** Trees, before them a fence, then the wall of a real stadium. */
function Backdrop({ stage }: { stage: number }) {
  const [wall, edge] = stage === 10 ? ["#f2c230", "#ffdf6b"] : stage > 7 ? ["#aeb9ca", "#dfe6f0"] : ["#8f9bb0", "#c4ccd8"];
  return (
    <svg className="treeline" viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {TREES.map(([x, scale], index) => (
        <g key={x} transform={`translate(${x} 200) scale(${scale})`}>
          <path d="M-9 0L-6 -60H6L9 0Z" fill="#7a4d27" stroke={INK} strokeWidth="4" />
          <path d="M-62 -42C-88 -66 -66 -104 -46 -100C-44 -142 34 -148 42 -108C74 -108 84 -62 56 -44C30 -30 -34 -30 -62 -42Z" fill={index % 2 ? "#3c8f35" : "#4aa23e"} stroke={INK} strokeWidth="4" />
        </g>
      ))}
      {stage < 4
        ? (
          <>
            <path d="M0 166H1600V174H0ZM0 184H1600V192H0Z" fill="#a5622f" stroke={INK} strokeWidth="3" />
            {Array.from({ length: 41 }, (_, post) => <path key={post} d={`M${post * 40 - 6} 202V160L${post * 40} 153L${post * 40 + 6} 160V202Z`} fill="#c9803f" stroke={INK} strokeWidth="3" />)}
          </>
        )
        : (
          <>
            <Shape d="M-10 202V142H1610V202Z" fill={wall} width={4} />
            <path d="M-10 142H1610V154H-10Z" fill={edge} stroke={INK} strokeWidth="4" />
            {Array.from({ length: 20 }, (_, joint) => <path key={joint} d={`M${joint * 84} 154V202`} stroke={INK} strokeWidth="2.5" opacity=".5" />)}
          </>
        )}
    </svg>
  );
}

export function Field({ stage }: { stage: number }) {
  const { far, near, line, patches, stripes, tufts } = TURFS[GROWN[stage]!]!;
  return (
    <>
      <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><Sky /></svg>
      <Backdrop stage={stage} />
      <svg className="turf" data-stage={stage} viewBox="0 0 800 460" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="turf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={far} /><stop offset="1" stopColor={near} /></linearGradient>
        </defs>
        <rect width="800" height="460" fill="url(#turf)" />
        {stripes && <path d={STRIPES} fill="#fff" opacity=".13" />}
        {patches && PATCHES.map(([x, z, size]) => {
          const [cx, cy] = at(x, z).split(" ");
          return (
            <g key={x}>
              <ellipse cx={cx} cy={cy} rx={size / z} ry={38 / z ** 2} fill={patches} />
              {/* Rain water, where nothing grows. */}
              {stage === 0 && <ellipse cx={cx} cy={cy} rx={(size * 0.65) / z} ry={20 / z ** 2} fill="#9fc4d8" stroke={INK} strokeWidth="2" vectorEffect="non-scaling-stroke" />}
            </g>
          );
        })}
        {line && <path d={LINES} fill={line} opacity=".85" />}
        {/* The shadow of what closes the pitch. */}
        <path d="M0 0H800V16H0Z" fill="#000" opacity=".28" />
        <path d="M0 0H800" stroke={INK} strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Tufts every={tufts} /></svg>
    </>
  );
}
