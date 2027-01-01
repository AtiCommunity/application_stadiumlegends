/** The stadium: from two jumpers for goalposts to a palace. Every level brings more supporters. Ground at 0, centre at 0. */
import type { ReactNode } from "react";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Group, INK, Ink, Shape } from "../character/ink.tsx";
import { stageOf } from "./stage.ts";

const SHIRTS = ["#ff5a4d", "#ffcf33", "#3f8bff", "#ffffff", "#8be04a"];
const FACES = ["#ffc89a", "#f7bfa0", "#bd7844", "#70442d"];

type Place = readonly [x: number, y: number];

/** Seats side by side, one row behind the other, the front row first. */
const rows = (count: number, perRow: number, halfWidth: number, front: number, rise: number): Place[] =>
  Array.from({ length: count * perRow }, (_, index) => {
    const row = Math.floor(index / perRow);
    return [-halfWidth + ((index % perRow) * 2 * halfWidth) / (perRow - 1), front - row * rise];
  });

/** The first `taken` seats to fill are spread over the whole stand. */
function Crowd({ seats, taken, seat }: { seats: readonly Place[]; taken: number; seat?: string }) {
  // 37 shares no divisor with any number of seats used here: each seat gets its own turn.
  const isTaken = (index: number) => (index * 37) % seats.length < taken;
  // From the back row to the front one.
  return seats.map((place, index) => ({ place, index })).reverse().map(({ place: [x, y], index }) => (
    <g key={index} transform={`translate(${x} ${y})`}>
      {seat && <path d="M-11 0V-17Q0 -24 11 -17V0Z" fill={seat} stroke={INK} strokeWidth="2.5" />}
      {isTaken(index) && (
        <g data-supporter="">
          {index % 4 === 0 && <path d="M-9 -8L-15 -32M9 -8L15 -32" stroke={INK} strokeWidth="5" strokeLinecap="round" />}
          <path d="M-12 0V-10Q0 -20 12 -10V0Z" fill={SHIRTS[(index * 3) % SHIRTS.length]} stroke={INK} strokeWidth="2.5" />
          <circle cy="-22" r="8.5" fill={FACES[(index * 7) % FACES.length]} stroke={INK} strokeWidth="2.5" />
        </g>
      )}
    </g>
  ));
}

const Flag = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0V-46" stroke={INK} strokeWidth="5" />
    <Shape d="M2 -46Q14 -54 24 -46T44 -46V-24Q34 -18 24 -24T2 -24Z" fill={fill} width={3.5} />
  </g>
);

const Floodlight = ({ x, height }: { x: number; height: number }) => (
  <g transform={`translate(${x} 0)`}>
    <Shape d={`M-7 0L-4 ${-height}H4L7 0Z`} fill="#8f9bb0" width={4} />
    <Shape d={`M-32 ${-height - 34}H32V${-height + 4}H-32Z`} fill="#5b6780" width={4} />
    {[-20, 0, 20].map((lamp) => <circle key={lamp} cx={lamp} cy={-height - 15} r="8" fill="#fff6b0" stroke={INK} strokeWidth="3" />)}
  </g>
);

/** Jumpers for goalposts, and a goat that was there first. */
const Field = () => (
  <>
    <Shape d="M-62 0Q-60 -18 -42 -18Q-22 -18 -20 0Z" fill="#e8413a" shade="M-40 -20H-16V2H-36Z" />
    <Shape d="M40 0Q42 -18 60 -18Q80 -18 82 0Z" fill="#3f8bff" shade="M62 -20H86V2H66Z" />
    <Group x={-4} y={-4} scale={0.9}>
      <path d="M-26 -24V0M-14 -24V0M14 -24V0M24 -24V0" stroke={INK} strokeWidth="8" />
      <Shape d="M-34 -26Q-36 -56 -6 -54H18Q34 -50 32 -26Q0 -14 -34 -26Z" fill="#fff" shade="M-40 -34H40V-10H-40Z" />
      <Shape d="M22 -44L32 -76Q52 -80 60 -60Q48 -52 42 -36Z" fill="#fff" />
      <path d="M36 -76Q30 -94 18 -92M42 -78Q40 -96 28 -98" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="45" cy="-66" r="3.5" fill={INK} />
      <Ink strokes={[[52, -56, 54, -46, 50, -40], [-34, -44, -44, -50, -42, -58]]} width={4} />
    </Group>
  </>
);

/** Planks on crates, kitchen chairs, and one umbrella for everybody. */
const Planks = ({ taken }: { taken: number }) => (
  <>
    <g transform="translate(-150 0)">
      <path d="M150 -30V-150" stroke={INK} strokeWidth="6" />
      <Shape d="M70 -118Q84 -168 150 -170Q216 -168 230 -118Q210 -130 190 -118Q170 -130 150 -118Q130 -130 110 -118Q90 -130 70 -118Z" fill="#ff5a4d" shade="M160 -176H236V-110H176Z" />
    </g>
    <Shape d="M-210 -66H210V-52H-210Z" fill="#b9793f" width={4} />
    <Shape d="M-190 -52H-150V0H-190ZM150 -52H190V0H150ZM-20 -52H20V0H-20Z" fill="#8a5a30" width={4} />
    <Shape d="M-240 -28H240V-14H-240Z" fill="#c9803f" width={4} />
    <Crowd seats={rows(2, 8, 190, -28, 38)} taken={taken} />
    <Shape d="M-226 -14H-196V0H-226ZM196 -14H226V0H196Z" fill="#8a5a30" width={4} />
  </>
);

const Stand = ({ halfWidth, height, fill = "#8f9bb0", children }: { halfWidth: number; height: number; fill?: string; children?: ReactNode }) => (
  <Shape d={`M${-halfWidth} 0V${-height}H${halfWidth}V0Z`} fill={fill} shade={`M${halfWidth * 0.5} 0L${halfWidth * 0.42} ${-height}H${halfWidth}V0Z`}>{children}</Shape>
);

/** Boards along the pitch, with advertising for nobody. */
const Boards = ({ halfWidth, colours }: { halfWidth: number; colours: readonly string[] }) =>
  colours.map((colour, index) => {
    const width = (2 * halfWidth) / colours.length;
    return <path key={index} d={`M${-halfWidth + index * width} 0V-20H${-halfWidth + (index + 1) * width}V0Z`} fill={colour} stroke={INK} strokeWidth="4" />;
  });

/** Concrete at last, under sheets of metal that do not match. */
const Shed = ({ taken }: { taken: number }) => (
  <>
    <Stand halfWidth={250} height={104} />
    <Crowd seats={rows(2, 18, 230, -26, 36)} taken={taken} seat="#c4ccd8" />
    {[-240, 0, 240].map((x) => <path key={x} d={`M${x} -20V-150`} stroke={INK} strokeWidth="7" />)}
    <Shape d="M-270 -142L-256 -174H256L270 -142Z" fill="#a8b2c2" width={4}>
      <path d="M-150 -180H-70V-130H-150Z" fill="#c9803f" /><path d="M90 -180H150V-130H90Z" fill="#3fb6a8" />
      {Array.from({ length: 26 }, (_, index) => <path key={index} d={`M${-250 + index * 20} -180V-136`} stroke={INK} strokeWidth="1.5" opacity=".5" />)}
    </Shape>
    <Boards halfWidth={250} colours={["#fff", "#fff", "#ffcf33", "#fff", "#fff"]} />
  </>
);

/** A real stand, its roof and its lights. */
const Arena = ({ taken }: { taken: number }) => (
  <>
    <Floodlight x={-330} height={200} /><Floodlight x={330} height={200} />
    <Stand halfWidth={290} height={142} />
    <Crowd seats={rows(3, 19, 268, -26, 36)} taken={taken} seat="#3f8bff" />
    {[-280, -94, 94, 280].map((x) => <path key={x} d={`M${x} -130V-184`} stroke={INK} strokeWidth="7" />)}
    <Shape d="M-316 -176L-290 -214H290L316 -176Z" fill="#2f6fe0" shade="M-320 -190H320V-170H-320Z" />
    <Flag x={-200} y={-214} fill="#ffcf33" /><Flag x={160} y={-214} fill="#ff5a4d" />
    <Boards halfWidth={290} colours={["#e8413a", "#fff", "#3f8bff", "#ffcf33", "#fff", "#e8413a"]} />
  </>
);

const Wing = ({ fill }: { fill: string }) => (
  <Sides><Shape d="M-290 0V-178L-384 -208V0Z" fill={fill} shade="M-340 4V-220H-280V4Z">
    {[0, 1, 2, 3, 4].map((row) => <path key={row} d={`M-290 ${-30 - row * 34}L-384 ${-34 - row * 40}`} stroke={INK} strokeWidth="3" />)}
  </Shape></Sides>
);

const Sides = ({ children }: { children: ReactNode }) => <>{children}<g transform="scale(-1 1)">{children}</g></>;

/** Stands all round, and a screen that shows the score when it feels like it. */
const Bowl = ({ taken }: { taken: number }) => (
  <>
    <Floodlight x={-350} height={246} /><Floodlight x={350} height={246} />
    <Wing fill="#7f8ca5" />
    <Stand halfWidth={292} height={176} />
    <Crowd seats={rows(4, 19, 270, -26, 35)} taken={taken} seat="#e8413a" />
    <Shape d="M-312 -206Q0 -262 312 -206L300 -184Q0 -234 -300 -184Z" fill="#f4f1e6" />
    <Shape d="M-84 -310H84V-226H-84Z" fill="#3a4152" />
    <path d="M-72 -298H72V-238H-72Z" fill="#0b2117" stroke={INK} strokeWidth="3" />
    <path d="M-44 -284H-24V-252H-44ZM24 -284H44M44 -284V-252M-5 -276V-274M-5 -262V-260" fill="none" stroke="#8be04a" strokeWidth="7" />
    <Flag x={-220} y={-218} fill="#ffcf33" /><Flag x={180} y={-222} fill="#3f8bff" />
    <Boards halfWidth={292} colours={["#3f8bff", "#8be04a", "#ffcf33", "#e8413a", "#fff", "#3f8bff", "#8be04a"]} />
  </>
);

/** Gold, towers, and a cup that can be seen from the next town. */
const Palace = ({ taken }: { taken: number }) => (
  <>
    <Sides>
      <Shape d="M-392 0V-214H-330V0Z" fill="#fff1c4" shade="M-352 4V-220H-326V4Z" />
      <Shape d="M-400 -210Q-404 -270 -361 -304Q-318 -270 -322 -210Z" fill="#8a2be0" shade="M-352 -310H-310V-204H-346Z" light="M-386 -226Q-386 -258 -368 -278L-364 -270Q-376 -254 -376 -226Z" />
      <circle cx="-361" cy="-306" r="8" fill="#ffcf33" stroke={INK} strokeWidth="4" />
      <Shape d="M-376 -100V-140Q-361 -160 -346 -140V-100Z" fill="#3a4152" width={4} />
    </Sides>
    <Stand halfWidth={326} height={178} fill="#f2c230" />
    <Crowd seats={rows(4, 20, 302, -26, 35)} taken={taken} seat="#8a2be0" />
    <Shape d="M-340 -182Q0 -252 340 -182V-210Q0 -284 -340 -210Z" fill="#ffcf33" shade="M-344 -190Q0 -260 344 -190V-176H-344Z" light="M-300 -214Q-180 -240 -60 -244V-240Q-180 -234 -300 -208Z" />
    <Group y={-240}>
      <path d="M-34 -62Q-66 -62 -58 -38Q-50 -20 -26 -24M34 -62Q66 -62 58 -38Q50 -20 26 -24" fill="none" stroke={INK} strokeWidth="14" />
      <path d="M-34 -62Q-66 -62 -58 -38Q-50 -20 -26 -24M34 -62Q66 -62 58 -38Q50 -20 26 -24" fill="none" stroke="#ffcf33" strokeWidth="6" />
      <Shape d="M-38 -74H38Q38 -24 10 -12V0H26V12H-26V0H-10V-12Q-38 -24 -38 -74Z" fill="#ffcf33" shade="M10 -80H44V16H14Z" light="M-28 -66H-18Q-18 -44 -10 -32Q-26 -42 -28 -66Z" />
    </Group>
    <Flag x={-230} y={-226} fill="#e8413a" /><Flag x={-140} y={-240} fill="#3f8bff" />
    <Flag x={110} y={-242} fill="#8be04a" /><Flag x={200} y={-230} fill="#e8413a" />
    <Boards halfWidth={326} colours={["#8a2be0", "#ffcf33", "#8a2be0", "#ffcf33", "#8a2be0", "#ffcf33", "#8a2be0"]} />
  </>
);

/** One per look, with the number of seats: enough for its last level. */
const LOOKS = [
  { Look: Field, seats: 0 },
  { Look: Planks, seats: 16 },
  { Look: Shed, seats: 36 },
  { Look: Arena, seats: 57 },
  { Look: Bowl, seats: 76 },
  { Look: Palace, seats: 80 },
] as const;

/** How many more come with each level: a full house at the last one. */
const PER_LEVEL = LOOKS.at(-1)!.seats / SETTINGS.club.upgrades.maxLevel;

/** `label` is null when the level is unknown: the drawing is then decoration only. */
export function Stadium({ level, label }: { level: number; label: string | null }) {
  const { Look } = LOOKS[stageOf(level)]!;
  return (
    <svg
      className="stand" viewBox="-400 -324 800 328" preserveAspectRatio="xMidYMax meet" data-upgrade="stadium"
      {...(label === null ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    >
      <Look taken={Math.round(level * PER_LEVEL)} />
    </svg>
  );
}
