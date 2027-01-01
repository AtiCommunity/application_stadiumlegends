import type { FC, ReactNode } from "react";
import { Both } from "../body.tsx";
import { INK, Ink, Shape, usePaint } from "../ink.tsx";
import { Bands, Flower, Line, Scatter, Star, type Spot } from "./prints.tsx";

const TORSO = "M-54 14C-34 6 -22 2 -20 -10C-8 4 8 4 20 -10C22 2 34 6 54 14C62 50 58 96 64 146C40 158 -40 158 -64 146C-58 96 -62 50 -54 14Z";
const SLEEVE = "M-52 12C-82 18 -94 46 -98 78C-84 88 -66 92 -52 86C-52 66 -46 50 -44 40Z";
const COLLAR = "M-22 -12C-10 8 10 8 22 -12L28 -4C14 18 -14 18 -28 -4Z";

/** The common cut. `print` is painted on the cloth, `children` sit on top of everything. */
function Jersey({ fill, sleeves = fill, collar = fill, print, sleevePrint = print, children }: {
  fill: string;
  sleeves?: string;
  collar?: string;
  print?: ReactNode;
  sleevePrint?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      <Shape d={TORSO} fill={fill} shade="M30 0C44 50 20 100 34 160L80 160L80 0Z" light="M-46 20C-50 50 -48 80 -50 110L-40 110C-40 80 -38 50 -34 18Z" lightOpacity={0.2}>
        {print}
      </Shape>
      <Both>
        {(right) => (
          <Shape d={SLEEVE} fill={sleeves} shade={right ? "M-104 10L-70 10C-86 40 -90 70 -86 96L-104 96Z" : "M-64 10C-76 50 -76 70 -72 96L-40 96L-40 10Z"}>
            {sleevePrint}
          </Shape>
        )}
      </Both>
      <Shape d={COLLAR} fill={collar} width={3.6} />
      {children}
    </>
  );
}

const Buttons = ({ fill, from = 34 }: { fill: string; from?: number }) =>
  [0, 1, 2, 3].map((index) => <circle key={index} cy={from + index * 30} r="5" fill={fill} stroke={INK} strokeWidth="3" />);

function BinBag() {
  return (
    <Jersey fill="#3c4250" collar="#f4c531">
      <path d="M-34 130C-20 118 -12 136 0 124C12 138 24 118 36 132L30 152L-32 152Z" fill="#fff" opacity=".14" />
      <Line d="M-44 30C-30 50 -40 70 -28 92M40 34C26 56 40 76 26 104M-10 30C-4 50 -14 70 -6 96" width={3} color="#8b94a8" />
      <Line d="M16 8C30 18 30 32 24 42M20 8C36 12 44 24 42 34" width={5} color="#f4c531" />
      <Ink strokes={[[-62, 120, -40, 108, -30, 124], [60, 104, 40, 96, 30, 112]]} />
    </Jersey>
  );
}

const SKY: readonly Spot[] = [[-36, 36], [30, 30], [-14, 70], [40, 74], [-44, 104], [14, 110], [-20, 138], [48, 134], [-78, 40], [-66, 70]];

function PyjamaTop() {
  return (
    <Jersey fill="#a9d4ff" collar="#fff" print={<Scatter at={SKY}><Star fill="#fff6a8" /></Scatter>}>
      <Line d="M0 12L0 150" width={3.4} />
      <Buttons fill="#fff" />
      <Shape d="M18 54L46 50L48 80C38 88 28 88 20 82Z" fill="#cfe6ff" width={3.4} />
      <Shape d="M24 50C22 36 40 32 42 48Z" fill="#b8865a" width={3} />
      <Line d="M29 44L29 45M37 43L37 44" width={4} />
    </Jersey>
  );
}

const GARDEN: readonly Spot[] = [[-38, 30], [32, 34], [-10, 58], [44, 76], [-46, 84], [12, 96], [-24, 120], [42, 126], [-80, 42], [-62, 66], [-84, 72]];

function HolidayShirt() {
  return (
    <Jersey fill="#e8452f" collar="#ffd9a0" print={<Scatter at={GARDEN}><g transform="scale(1.5)"><Flower petals="#fff3d0" heart="#ffc21a" /></g></Scatter>}>
      <Line d="M0 12L0 150" width={3.4} />
      <Buttons fill="#ffd9a0" />
      <Shape d="M-24 -6L-34 22L-4 12Z" fill="#ffd9a0" width={3.4} />
      <Shape d="M24 -6L34 22L4 12Z" fill="#ffd9a0" width={3.4} />
    </Jersey>
  );
}

function ItchyJumper() {
  const zigzag = (y: number) => `M-70 ${y}${"l10 -10l10 10".repeat(7)}`;
  return (
    <Jersey
      fill="#2f8a57"
      collar="#d9372f"
      print={<><Bands from={18} step={104} count={2} height={16} fill="#d9372f" /><Line d={zigzag(48)} width={5} color="#fff" /><Line d={zigzag(140)} width={5} color="#fff" /></>}
      sleevePrint={<Bands from={60} step={20} count={2} height={9} fill="#d9372f" />}
    >
      {/* A reindeer, according to the person who knitted it. */}
      <Shape d="M-22 72C-24 60 24 60 22 72C22 92 12 108 0 108C-12 108 -22 92 -22 72Z" fill="#a8693a" width={4} />
      <Line d="M-14 62L-24 50M-20 55L-28 56M14 62L24 50M20 55L28 56" width={4.4} />
      <circle cx="-8" cy="78" r="5.5" fill="#fff" stroke={INK} strokeWidth="2.6" /><circle cx="10" cy="76" r="7" fill="#fff" stroke={INK} strokeWidth="2.6" />
      <circle cx="-7" cy="79" r="2" fill={INK} /><circle cx="8" cy="77" r="2" fill={INK} />
      <circle cy="96" r="7" fill="#ff4538" stroke={INK} strokeWidth="3" />
      <Line d="M-58 148C-62 158 -52 162 -56 170" width={3} color="#2f8a57" />
    </Jersey>
  );
}

function PrintedTuxedo() {
  return (
    <Jersey fill="#2c2b38" collar="#2c2b38" sleevePrint={null} print={<path d="M-26 0L0 118L26 0Z" fill="#fff" />}>
      <Line d="M-26 4L-38 40L-26 46L0 118M26 4L38 40L26 46L0 118" width={3.6} />
      <circle cy="58" r="3.6" fill={INK} /><circle cy="78" r="3.6" fill={INK} />
      <Shape d="M0 30C-10 18 -22 18 -24 22L-22 42C-14 44 -6 38 0 32C6 38 14 44 22 42L24 22C22 18 10 18 0 30Z" fill="#d22b3f" width={4} />
      <Shape d="M28 60L46 56L46 62L30 66Z" fill="#fff" width={3} />
      <Flowered />
    </Jersey>
  );
}

const Flowered = () => <g transform="translate(-42 62) scale(1.2)"><Flower petals="#ff7fae" heart="#ffe27a" /></g>;

const Can = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <Shape d="M-14 -20C-14 -25 14 -25 14 -20L14 18C14 24 -14 24 -14 18Z" fill="#d5dbe4" shade="M4 -26L20 -26L20 26L6 26Z" width={3.6}>
      <path d="M-20 -12L20 -12L20 10L-20 10Z" fill={fill} />
    </Shape>
    <Line d="M-14 -18C-8 -13 8 -13 14 -18" width={2.6} />
  </g>
);

function TinCans() {
  return (
    <Jersey fill="#7c6a55" collar="#c9a66b">
      {([[-36, 46, "#e4572e"], [0, 50, "#4caf50"], [36, 46, "#3f7fd8"], [-38, 92, "#ffcf33"], [0, 98, "#d84f9a"], [38, 92, "#e4572e"], [-38, 134, "#4caf50"], [0, 138, "#ffcf33"], [38, 134, "#8a5ad0"]] as const)
        .map(([x, y, fill]) => <Can key={`${x} ${y}`} x={x} y={y} fill={fill} />)}
    </Jersey>
  );
}

function Chainmail() {
  const rings = Array.from({ length: 16 }, (_, row) =>
    `M${-106 + (row % 2) * 8} ${4 + row * 10}${"q8 11 16 0".repeat(13)}`).join("");
  return (
    <Jersey fill="#98a3b3" collar="#6d7787" print={<Line d={rings} width={2.8} color="#4d5664" />}>
      <Shape d="M-20 52L20 52L20 78C20 94 8 102 0 106C-8 102 -20 94 -20 78Z" fill="#c62f3b" width={4}>
        <path d="M-5 48h10v60h-10ZM-24 68h48v10h-48Z" fill="#ffd23f" />
      </Shape>
    </Jersey>
  );
}

/** Very expensive cloth. Only intelligent people can see it. */
function InvisibleShirt() {
  const paint = usePaint();
  return (
    <>
      <Shape d={TORSO} fill={paint("skin")} shade="M30 0C44 50 20 100 34 160L80 160L80 0Z" />
      <Both>{() => <Shape d="M-52 14C-76 20 -86 46 -88 78C-80 84 -68 86 -60 82C-58 66 -50 50 -46 40Z" fill={paint("skin")} />}</Both>
      <Ink strokes={[[-34, 56, -22, 66, -8, 58], [34, 56, 22, 66, 8, 58], [-30, 124, 0, 134, 30, 124], [0, 104, -4, 109, 0, 114]]} />
      <Ink width={2.4} strokes={[[-8, 74, -4, 80, -6, 86], [0, 72, 2, 80, 0, 88], [8, 74, 6, 80, 9, 86]]} />
      <g fill="none" stroke="#fff" strokeWidth="3.4" strokeDasharray="7 8" strokeLinecap="round"><path d={TORSO} transform="translate(0 2) scale(1.06 1)" /></g>
      <Scatter at={[[-50, 34], [46, 98], [-30, 92], [60, 40]]}><Star fill="#fff6a8" /></Scatter>
      <Shape d="M34 128L56 122L62 142L40 148Z" fill="#fff" width={3} />
      <Line d="M42 133L53 130M44 140L55 137" width={2.4} />
    </>
  );
}

export const SHIRTS: Record<string, FC> = {
  "bin-bag": BinBag,
  "pyjama-top": PyjamaTop,
  "holiday-shirt": HolidayShirt,
  "itchy-jumper": ItchyJumper,
  "printed-tuxedo": PrintedTuxedo,
  "tin-cans": TinCans,
  "chainmail": Chainmail,
  "invisible-shirt": InvisibleShirt,
};
