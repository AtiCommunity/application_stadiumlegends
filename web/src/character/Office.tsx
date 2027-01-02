/** The job agency, from the garden shed to the top floor, and who works there. Both depend on how far the player has come. */
import type { ReactElement, ReactNode } from "react";
import type { Outfit } from "../../../server/src/game/gear.ts";
import type { Look } from "../../../server/src/look.ts";
import { FineWalls, ShedWalls, TopWalls } from "../activities/rooms.tsx";
import { Floor, Scenery, times } from "../activities/scenery.tsx";
import type { Tier } from "../tiers.ts";
import { Portrait } from "./Character.tsx";
import { Combed, Glasses, Jacket, Lanyard, Suit } from "./clothes.tsx";
import { Ink, INK, Shape } from "./ink.tsx";

/** Small jobs, pinned to a door that leads nowhere. */
const Shed = () => (
  <>
    <ShedWalls />
    <Floor color="#8a6a42" edge="#6e5330" />
    <Shape d="M270 96L452 90L456 250L274 256Z" fill="#c99a62" width={6} />
    {([[286, 108, "#fff6dc", -5], [346, 104, "#ffe98a", 4], [400, 110, "#fff6dc", -3], [292, 178, "#ffc2dd", 5], [350, 174, "#fff6dc", -6], [404, 182, "#bfe6ff", 6]] as const).map(([x, y, fill, rotate]) => (
      <g key={`${x}`} transform={`translate(${x} ${y}) rotate(${rotate})`}>
        <Shape d="M0 0H42V56H0Z" fill={fill} width={3.5} />
        <path d="M8 20H34M8 31H30M8 42H24" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="21" cy="6" r="6" fill="#e8413a" stroke={INK} strokeWidth="3" />
      </g>
    ))}
    {/* The archives. */}
    {([[560, 262, 150, 84], [586, 190, 112, 72]] as const).map(([x, y, width, height]) => (
      <g key={x}>
        <path d={`M${x + 16} ${y + 4}l8-34l34 6l-4 28M${x + 54} ${y + 4}l6-24l36-4l2 28`} fill="#fff6dc" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <Shape d={`M${x} ${y}H${x + width}L${x + width - 6} ${y + height}H${x + 6}Z`} fill="#b5834a" shade={`M${x + width - 34} ${y - 4}H${x + width + 4}V${y + height + 4}H${x + width - 36}Z`} width={5}>
          <path d={`M${x + width / 2 - 10} ${y}H${x + width / 2 + 10}V${y + height}H${x + width / 2 - 10}Z`} fill="#dcc08a" />
        </Shape>
      </g>
    ))}
  </>
);

/** A wall that has seen better days. */
const Backroom = () => (
  <>
    <rect width="800" height="520" fill="#b9a98a" />
    <path d="M0 0H800V90Q600 70 420 96T0 84Z" fill="#8f8168" opacity=".45" />
    <path d="M0 340H800V520H0Z" fill="#7d6a4c" />
    <path d="M0 340H800" stroke={INK} strokeWidth="4" />
    <g transform="translate(560 120)">
      <Shape d="M0 0H170V300H0Z" fill="#7f93a8" shade="M110-4H176V304H110Z" />
      {[14, 108, 202].map((y) => (
        <g key={y}>
          <Shape d={`M14 ${y}H156V${y + 82}H14Z`} fill="#94a9bf" width={4} />
          <path d={`M66 ${y + 34}H104V${y + 46}H66Z`} fill="#dfe5ee" stroke={INK} strokeWidth="3" />
        </g>
      ))}
      <Shape d="M30 112L92 84L120 128L60 140Z" fill="#fff6dc" width={3} />
    </g>
    <g transform="translate(270 70) rotate(-4)">
      <Shape d="M0 0H150V180H0Z" fill="#fff6dc" width={4} />
      <path d="M20 24H130V104H20Z" fill="#8ecbff" stroke={INK} strokeWidth="3" />
      <path d="M44 96Q75 30 106 96" fill="none" stroke={INK} strokeWidth="6" />
      <Ink strokes={[[24, 124, 75, 120, 126, 124], [24, 142, 75, 138, 126, 142], [24, 160, 60, 156, 90, 160]]} width={4} />
    </g>
    <path d="M90 0V70" stroke={INK} strokeWidth="5" />
    <Shape d="M40 110Q44 66 90 66Q136 66 140 110Z" fill="#3f9a28" shade="M96 60H150V116H96Z" />
  </>
);

/** White walls, a plant that is watered, and figures that go up. */
const Agency = () => (
  <>
    <FineWalls accent="#2f7fb8" />
    <Floor color="#c9b08a" edge="#a88c62" />
    <Shape d="M282 76H498V216H282Z" fill="#fff" width={6} />
    {[30, 52, 46, 78, 100].map((height, bar) => <Shape key={bar} d={`M${302 + bar * 38} ${202 - height}h24v${height}h-24Z`} fill={bar === 4 ? "#3fae5a" : "#8ecbff"} width={3.5} />)}
    <path d="M304 156L352 134L390 140L428 108L474 90" fill="none" stroke="#e8413a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <Shape d="M560 96H760V330H560Z" fill="#fff" width={5} />
    {times(3).map((shelf) => (
      <g key={shelf}>
        <path d={`M572 ${108 + shelf * 74}H748V${170 + shelf * 74}H572Z`} fill="#d9dee8" stroke={INK} strokeWidth="4" />
        {times(6).filter((file) => shelf !== 1 || file < 4).map((file) => <Shape key={file} d={`M${580 + file * 27} ${118 + shelf * 74}h23v52h-23Z`} fill={["#2f7fb8", "#2f7fb8", "#e8a03a"][(file + shelf) % 3]!} width={3.5}><path d={`M${586 + file * 27} ${128 + shelf * 74}h11v14h-11Z`} fill="#fff" /></Shape>)}
      </g>
    ))}
    <path d="M522 280Q500 220 480 226M524 280Q520 200 534 184M526 280Q550 216 566 232" fill="none" stroke={INK} strokeWidth="5" />
    <Shape d="M524 270Q470 260 470 212Q516 222 524 270ZM524 260Q496 190 534 160Q562 208 524 260ZM526 270Q534 216 580 214Q574 262 526 270Z" fill="#3f9a4a" width={4} />
    <Shape d="M494 278H556L548 340H502Z" fill="#fff" shade="M534 274H560V344H530Z" width={5} />
  </>
);

/** The top floor. The jobs found here are the same, but the contracts are bound in leather. */
const TopFloor = () => (
  <>
    <TopWalls accent="#ffcf33" />
    <Floor color="#3a4468" edge="#ffcf33" />
    <Shape d="M420 256H770V336H420Z" fill="#6b3f2a" shade="M420 312H770V340H420Z" width={5}>
      <path d="M508 256V336M596 256V336M684 256V336" stroke={INK} strokeWidth="4" />
    </Shape>
    <path d="M494 288v16M522 288v16M670 288v16M698 288v16" stroke="#ffcf33" strokeWidth="6" strokeLinecap="round" />
    <Shape d="M410 246H780V260H410Z" fill="#eef2f8" width={4} />
    {/* A handshake with somebody important. */}
    <Shape d="M440 176H532V246H440Z" fill="#ffcf33" width={4} /><path d="M450 186H522V236H450Z" fill="#8ecbff" stroke={INK} strokeWidth="3" />
    <path d="M462 236V222Q462 212 472 212H480V236ZM510 236V222Q510 212 500 212H492V236Z" fill="#1b1e2b" /><path d="M478 222H494" stroke="#f2c9a0" strokeWidth="7" /><path d="M471 203h.1M501 203h.1" stroke="#f2c9a0" strokeWidth="15" strokeLinecap="round" />
    {[[566, "#7a1f3d"], [586, "#31508f"], [606, "#7a1f3d"], [626, "#7a1f3d"]].map(([x, fill]) => <Shape key={x} d={`M${x} 184H${Number(x) + 18}V246H${x}Z`} fill={fill as string} width={3.5}><path d={`M${x} 196H${Number(x) + 18}V202H${x}Z`} fill="#ffcf33" /></Shape>)}
    <path d="M704 212Q700 176 724 150Q744 134 758 150" fill="none" stroke={INK} strokeWidth="9" /><path d="M704 212Q700 176 724 150Q744 134 758 150" fill="none" stroke="#3f9a4a" strokeWidth="4" />
    {[[712, 168], [730, 146], [756, 152]].map(([x, y]) => <g key={x}><path d={`M${x! - 9} ${y}h.1M${x! + 9} ${y}h.1M${x} ${y! - 9}h.1M${x} ${y! + 9}h.1`} stroke={INK} strokeWidth="19" strokeLinecap="round" /><path d={`M${x! - 9} ${y}h.1M${x! + 9} ${y}h.1M${x} ${y! - 9}h.1M${x} ${y! + 9}h.1`} stroke="#fff" strokeWidth="13" strokeLinecap="round" /><circle cx={x} cy={y} r="4" fill="#e85fa8" /></g>)}
    <Shape d="M682 210H728L720 246H690Z" fill="#eef2f8" shade="M710 206H732V250H706Z" width={4} />
  </>
);

/** Planks on two barrels. The mug has a tenant. */
const Planks = () => (
  <>
    <Shape d="M40 20H160V90H40Z" fill="#7a5630" width={4}><path d="M40 44H160M40 66H160" stroke={INK} strokeWidth="3" /></Shape>
    <Shape d="M4 18H56V90H4ZM144 18H196V90H144Z" fill="#8b98a5" shade="M40 14H60V94H40ZM180 14H200V94H180Z" width={4} />
    <path d="M4 42H56M144 42H196" stroke={INK} strokeWidth="4" />
    <Shape d="M-10 4L210 8V22L-10 20Z" fill="#b5834a" width={4}><path d="M-10 12Q60 8 110 14T210 14" fill="none" stroke="#7a5630" strokeWidth="3" /></Shape>
    <Shape d="M24-16H50V6H24Z" fill="#8b98a5" width={3.5} /><path d="M32-16Q26-34 36-34Q44-40 44-26Q50-24 46-16" fill="#8fd14f" stroke={INK} strokeWidth="3" />
    <Shape d="M128-2L172-8L176 4L132 9Z" fill="#fff6dc" width={3} /><path d="M140 0L164-3" stroke={INK} strokeWidth="2.5" />
  </>
);

const Counter = () => (
  <>
    <Shape d="M-10 14H210V90H-10Z" fill="#a5622f" shade="M-10 44H210V90H-10Z" width={4} />
    <Shape d="M-10 6H210V20H-10Z" fill="#c9803f" width={4} />
    <Shape d="M22-14H52V8H22Z" fill="#fff" width={3} shade="M40-16H56V10H40Z" />
    <path d="M52-9Q64-9 62-1Q60 5 52 3" fill="none" stroke={INK} strokeWidth="3.5" />
    <Shape d="M118 2L168-2L170 5L120 9Z" fill="#fff6dc" width={3} />
    <path d="M70 34H130V60H70Z" fill="#fff6dc" stroke={INK} strokeWidth="3" />
    <circle cx="86" cy="45" r="3" fill={INK} /><circle cx="114" cy="45" r="3" fill={INK} />
    <path d="M84 56Q100 46 116 56" fill="none" stroke={INK} strokeWidth="3.5" />
  </>
);

/** A computer, turned so that nobody reads it. */
const Workstation = () => (
  <>
    <Shape d="M-10 18H210V90H-10Z" fill="#fff" shade="M-10 62H210V90H-10Z" width={4} />
    <path d="M-10 40H210" stroke="#2f7fb8" strokeWidth="9" />
    <Shape d="M-10 6H210V20H-10Z" fill="#d9b98a" width={4} />
    <Shape d="M150-30H204L198 6H144Z" fill="#3a4356" shade="M184-34H208V10H178Z" width={4} /><circle cx="174" cy="-12" r="5" fill="#8ecbff" /><path d="M134 7H200" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <Shape d="M14-14H38V8H14Z" fill="#2f7fb8" width={3.5} /><path d="M20-14V-30M27-14L31-32M33-14L40-26" stroke={INK} strokeWidth="5" strokeLinecap="round" />
  </>
);

/** Marble on dark wood. One pen, and it is for signing. */
const Marble = () => (
  <>
    <Shape d="M-10 18H210V90H-10Z" fill="#4a2b20" shade="M-10 60H210V90H-10Z" width={4} />
    <path d="M14 32H92V72H14ZM108 32H186V72H108Z" fill="none" stroke="#ffcf33" strokeWidth="3.5" />
    <Shape d="M-10 4H210V20H-10Z" fill="#eef2f8" width={4}><path d="M10 20Q30 8 60 14M120 4Q140 18 176 8" fill="none" stroke="#b9c2d4" strokeWidth="3" /></Shape>
    <Shape d="M116-1L176-5L182 5L120 9Z" fill="#7a1f3d" width={3.5} /><path d="M124 1L172-2L174 2L126 5Z" fill="#fff" />
    <path d="M164-4L184-34" stroke={INK} strokeWidth="9" strokeLinecap="round" /><path d="M164-4L184-34" stroke="#ffcf33" strokeWidth="4" strokeLinecap="round" />
    <Shape d="M10-4Q10-18 26-18Q42-18 42-4Z" fill="#ffcf33" width={3.5} /><path d="M6-2H46V6H6ZM26-18V-23" fill="#1b1e2b" stroke={INK} strokeWidth="4" />
  </>
);

interface Agent {
  Room: () => ReactElement;
  Desk: () => ReactElement;
  look: Look;
  outfit?: Outfit;
  costume?: ReactNode;
  /** On the head. */
  wears?: ReactNode;
}

/** One for each tier. Nobody has ever seen any of them away from the counter. */
const AGENTS: readonly Agent[] = [
  { Room: Shed, Desk: Planks, look: { skin: 2, head: 1, eyes: 3, nose: 2, mouth: 2, ears: 2, hair: 2, hairColor: 2, facialHair: 1 }, outfit: { shirt: "itchy-jumper" } },
  { Room: Backroom, Desk: Counter, look: { skin: 1, head: 4, eyes: 4, nose: 3, mouth: 1, ears: 1, hair: 6, hairColor: 6, facialHair: 0 }, outfit: { shirt: "printed-tuxedo", accessory: "office-tie" } },
  {
    Room: Agency, Desk: Workstation,
    look: { skin: 2, head: 2, eyes: 0, nose: 0, mouth: 3, ears: 0, hair: 9, hairColor: 2, facialHair: 0 },
    costume: <><Suit fill="#8ecbff" trousers="#3a4356"><path d="M-30-14L0 30L30-14" fill="#fff" stroke={INK} strokeWidth="5" /><path d="M0 30V172" stroke={INK} strokeWidth="4" /></Suit><Lanyard /></>,
  },
  {
    Room: TopFloor, Desk: Marble,
    look: { skin: 4, head: 0, eyes: 0, nose: 2, mouth: 3, ears: 0, hair: 1, hairColor: 4, facialHair: 0 },
    costume: <Jacket fill="#26305a" lapel="#1a2244" tie="#7a1f3d" pocket="#fff" double />,
    wears: <><Combed /><Glasses /></>,
  },
];

export function Office({ tier }: { tier: Tier }) {
  const { Room } = AGENTS[tier]!;
  return <Scenery><Room /></Scenery>;
}

/** Behind the counter. */
export function Clerk({ tier }: { tier: Tier }) {
  const { Desk, look, outfit, costume, wears } = AGENTS[tier]!;
  return (
    <>
      <Portrait look={look} outfit={outfit} costume={costume}>{wears}</Portrait>
      <svg className="desk" viewBox="0 0 200 74" aria-hidden="true"><Desk /></svg>
    </>
  );
}
