/** Outdoors and sports halls, from the waste ground to the training centre. Same frame as `places.tsx`: the floor starts at 330, and only 200 to 600 shows on a phone. */
import type { ReactElement } from "react";
import { INK, Shape } from "../character/ink.tsx";
import type { Tier } from "../tiers.ts";
import { Floor, Goal, Scenery, Stand, times } from "./scenery.tsx";

/** What the sky does. */
export type Mood = "day" | "dusk" | "rain" | "night";

const SKY = { day: "#8fd0ff", dusk: "#ffc27a", rain: "#7d90ab", night: "#141d47" } as const;

const Sky = ({ mood, sunX = 255 }: { mood: Mood; sunX?: number }) => (
  <>
    <rect width="800" height="520" fill={SKY[mood]} />
    {mood === "day" && <circle cx={sunX} cy="80" r="36" fill="#ffe14d" stroke={INK} strokeWidth="4" />}
    {mood === "dusk" && <><path d="M0 130H800V340H0Z" fill="#ff9d6b" opacity=".7" /><circle cx={sunX} cy="176" r="48" fill="#ff6b4a" stroke={INK} strokeWidth="4" /></>}
    {mood === "night" && (
      <>
        <path d={times(30).map((star) => `M${(star * 137) % 800} ${(star * 71) % 170}h.1`).join("")} stroke="#fff6c9" strokeWidth="6" strokeLinecap="round" />
        <Shape d="M560 40A46 46 0 1 0 590 110A38 38 0 1 1 560 40Z" fill="#fff6c9" width={4} />
      </>
    )}
    {(mood === "rain" ? [[250, 70, 1.3], [480, 50, 1.6], [90, 60, 1.2], [700, 80, 1.3]] : mood === "day" ? [[480, 62, 1], [90, 90, 0.9], [700, 70, 1]] : []).map(([x, y, scale]) => (
      <path key={x} d="M-60 16C-84 16-82-8-60-8C-58-30-28-34-18-18C-6-40 34-34 34-10C60-16 72 14 48 16Z" transform={`translate(${x} ${y}) scale(${scale})`} fill={mood === "rain" ? "#55637d" : "#fff"} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    ))}
  </>
);

/** Over everything: the light of the hour, and the rain. */
const Weather = ({ mood }: { mood: Mood }) => (
  <>
    {mood === "night" && <path d="M0 130H800V520H0Z" fill="#0c1230" opacity=".5" />}
    {mood === "dusk" && <path d="M0 0H800V520H0Z" fill="#ff7a3d" opacity=".12" />}
    {mood === "rain" && (
      <g className="rain">
        <path d={times(90).map((drop) => `M${(drop * 97) % 860 - 20} ${(drop * 211) % 1040 - 520}l-8 34`).join("")} stroke="#d7ecff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      </g>
    )}
  </>
);

/** Mown in stripes, in perspective. */
const Lawn = ({ light, dark }: { light: string; dark: string }) => (
  <>
    <Floor color={dark} edge={dark} />
    {times(7).map((stripe) => <path key={stripe} d={`M${400 + (stripe * 2 - 7) * 52} 332H${400 + (stripe * 2 - 6) * 52}L${400 + (stripe * 2 - 6) * 110} 522H${400 + (stripe * 2 - 7) * 110}Z`} fill={light} />)}
    <path d="M-10 330H810" stroke={INK} strokeWidth="4" />
  </>
);

const Markings = () => <path d="M-10 352H810M150 352L90 430H710L650 352" fill="none" stroke="#fff" strokeWidth="6" opacity=".9" />;

const Tyre = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <Shape d="M-38-10A38 12 0 0 1 38-10V4A38 12 0 0 1-38 4Z" fill="#4a4356" width={4} />
    <ellipse cy="-10" rx="18" ry="5" fill={INK} />
  </g>
);

/** Two sticks and a string. The string is lent by a neighbour. */
const Sticks = () => (
  <>
    <Shape d="M222 340L214 190L226 188L236 340ZM572 340L582 196L594 198L586 340Z" fill="#a5622f" width={4} />
    <path d="M218 196Q400 236 588 202" fill="none" stroke={INK} strokeWidth="5" />
    <Shape d="M360 212L398 216L394 262L356 256Z" fill="#fff" width={3.5} />
    <Shape d="M420 217L442 216L444 246L466 252L462 264L426 262Z" fill="#8fd14f" width={3.5} />
  </>
);

/** Nobody knows who it belongs to. Nobody has asked. */
export const WasteGround = ({ mood, goal }: GroundProps) => (
  <Scenery>
    <Sky mood={mood} />
    <Shape d="M-10 260L60 250L64 130L96 130L100 236L180 226V340H-10ZM620 340V236L700 220V90H726V226L810 240V340Z" fill="#a89bb3" width={4} />
    {times(21).map((sheet) => (
      <Shape key={sheet} d={`M${sheet * 40 - 10} 340V${238 + (sheet * 7) % 5 * 5}L${sheet * 40 + 31} ${240 + (sheet * 11) % 4 * 5}V340Z`} fill={["#8a9aa8", "#a5613f", "#9aaab5", "#7a8a96"][sheet % 4]!} shade={`M${sheet * 40 + 18} 200H${sheet * 40 + 34}V344H${sheet * 40 + 18}Z`} width={3.5} />
    ))}
    <Shape d="M466 262L534 256L538 302L470 306Z" fill="#ffe9a8" width={4} />
    <path d="M482 272L520 294M520 270L484 296" stroke="#e8413a" strokeWidth="7" strokeLinecap="round" />
    {goal && <Sticks />}
    <Floor color="#9a7444" edge="#b58c56" />
    {[[120, 356], [122, 340], [118, 324]].map(([x, y]) => <Tyre key={y} x={x!} y={y!} />)}
    <Shape d="M600 352Q610 318 640 326Q656 300 684 322Q716 318 722 352Z" fill="#8b8f9c" shade="M600 342H724V356H600Z" width={4} />
    {[[300, 380, 60, 9], [560, 430, 90, 11], [170, 460, 80, 10]].map(([x, y, width, height]) => <ellipse key={x} cx={x} cy={y} rx={width} ry={height} fill="#7d5a30" />)}
    {[[232, 352], [392, 346], [560, 356], [470, 410], [250, 440], [60, 420]].map(([x, y]) => <path key={x} d={`M${x} ${y}l-10-20M${x} ${y}v-26M${x} ${y}l11-18`} stroke="#4f8f2e" strokeWidth="5" strokeLinecap="round" />)}
    <Weather mood={mood} />
  </Scenery>
);

const ROOFS = ["#c8553a", "#8a3c27", "#b5573c", "#9a4a30"];

/** The pitch of the town: a hedge, a railing, and a stand for those who come on Sundays. */
const TownPitch = ({ mood, goal }: GroundProps) => (
  <Scenery>
    <Sky mood={mood} />
    {times(8).map((house) => (
      <g key={house} transform={`translate(${house * 104 - 20} ${(house * 5) % 3 * 8})`}>
        <Shape d="M6 200H94V330H6Z" fill={["#ffe9c9", "#f2c9a0", "#fff", "#dfe5ee"][house % 4]!} width={4} />
        <Shape d="M-4 202L50 158L104 202Z" fill={ROOFS[house % 4]!} width={4} />
        <path d="M22 216h20v22h-20ZM58 216h20v22h-20Z" fill="#6f8fb5" stroke={INK} strokeWidth="3" />
      </g>
    ))}
    <path d={"M-10 340V272" + times(21).map((leaf) => `Q${leaf * 40 + 10} ${246 + (leaf * 7) % 3 * 6} ${leaf * 40 + 30} 270`).join("") + "V340Z"} fill="#2f7d3c" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    {goal
      ? <Goal />
      : (
        <>
          <Shape d="M216 236H404L396 250H224Z" fill="#3f8bff" width={4} />
          <Shape d="M232 250H240V330H232ZM382 250H390V330H382Z" fill="#dfe5ee" width={3} />
          <Shape d="M236 288H386V300H236ZM226 308H396V322H226Z" fill="#d9a05c" width={4} />
        </>
      )}
    <path d={times(20).map((post) => `M${post * 42} 300V336`).join("") + "M-10 302H810"} stroke={INK} strokeWidth="9" />
    <path d={times(20).map((post) => `M${post * 42} 300V336`).join("") + "M-10 302H810"} stroke="#fff" strokeWidth="5" />
    <Floor color="#3f9a28" edge="#57b53a" />
    <path d="M-10 420H810V470H-10Z" fill="#57b53a" />
    <Markings />
    <Weather mood={mood} />
  </Scenery>
);

const Floodlight = ({ x, top }: { x: number; top: number }) => (
  <>
    <Shape d={`M${x - 5} ${top + 30}H${x + 5}L${x + 8} 330H${x - 8}Z`} fill="#c4ccd8" width={3.5} />
    <Shape d={`M${x - 40} ${top}H${x + 40}V${top + 38}H${x - 40}Z`} fill="#5b6780" width={4} />
    <path d={times(6).map((lamp) => `M${x - 26 + (lamp % 3) * 26} ${top + 11 + Math.floor(lamp / 3) * 16}h.1`).join("")} stroke="#fffbd6" strokeWidth="12" strokeLinecap="round" />
  </>
);

/** The academy: a club house in glass, floodlights, and grass that has its own gardener. */
const Academy = ({ mood, goal }: GroundProps) => (
  <Scenery>
    <Sky mood={mood} sunX={110} />
    <path d="M-10 330V236Q90 190 200 226Q320 180 430 222Q560 176 680 224Q760 200 810 220V330Z" fill="#4f9a5a" stroke={INK} strokeWidth="4" />
    <Floodlight x={170} top={60} /><Floodlight x={630} top={60} />
    <Shape d="M226 176H576V330H226Z" fill="#f4f6fa" shade="M226 300H576V332H226Z" width={4} />
    <Shape d="M208 158H594V180H208Z" fill="#2f5fa8" width={4} />
    {times(7).map((pane) => <Shape key={pane} d={`M${238 + pane * 47} 192H${280 + pane * 47}V252H${238 + pane * 47}Z`} fill="#8ecbff" light={`M${244 + pane * 47} 192H${258 + pane * 47}L${246 + pane * 47} 252H${236 + pane * 47}Z`} width={3.5} />)}
    <path d="M238 274H566" stroke="#2f5fa8" strokeWidth="8" />
    {[[76, "#e8413a"], [720, "#ffcf33"]].map(([x, color]) => <g key={x}><path d={`M${x} 110V330`} stroke={INK} strokeWidth="7" /><Shape d={`M${x} 112q30-14 58 0v36q-28-12-58 0Z`} fill={color as string} width={4} /></g>)}
    {goal && <Goal />}
    <path d={times(27).map((post) => `M${post * 32 - 10} 286V332`).join("") + "M-10 288H810"} stroke="#2c6b4a" strokeWidth="4" />
    <Lawn light="#57b53a" dark="#41a028" />
    <Markings />
    <Weather mood={mood} />
  </Scenery>
);

/** The training centre of the great: an arena in steel and glass, and a screen that saw everything. */
const Centre = ({ mood, goal }: GroundProps) => (
  <Scenery>
    <Sky mood={mood} sunX={70} />
    <path d="M150 20L40 330H290ZM650 20L510 330H760Z" fill="#fffbd6" opacity={mood === "day" ? ".22" : ".3"} />
    <Shape d="M-10 330V176Q400 20 810 176V330Z" fill="#31406b" shade="M-10 270H810V332H-10Z" width={5} />
    <Shape d="M-10 196V160Q400 2 810 160V196Q400 42-10 196Z" fill="#eef2f8" shade="M-10 196V184Q400 30 810 184V196Q400 42-10 196Z" width={4} />
    <path d={times(17).map((beam) => `M${beam * 50} ${190 - 96 * (1 - ((beam * 50 - 400) / 400) ** 2)}V330`).join("")} stroke="#8ecbff" strokeWidth="5" opacity=".75" />
    <Floodlight x={150} top={16} /><Floodlight x={650} top={16} />
    {!goal && (
      <>
        <Shape d="M282 120H518V246H282Z" fill="#101a33" width={6} />
        <path d="M296 134H504V232H296Z" fill="#1f8a4c" />
        <path d="M400 134V232M296 156H322V210H296M504 156H478V210H504" stroke="#d6f2e0" strokeWidth="3" fill="none" /><circle cx="400" cy="183" r="18" fill="none" stroke="#d6f2e0" strokeWidth="3" />
        <path d="M340 160h.1M352 208h.1M376 184h.1" stroke="#ffcf33" strokeWidth="11" strokeLinecap="round" /><path d="M430 158h.1M452 200h.1M424 212h.1" stroke="#ff5a4d" strokeWidth="11" strokeLinecap="round" />
      </>
    )}
    <Shape d="M-10 284H810V330H-10Z" fill="#101a33" width={4} />
    <path d={times(20).map((arrow) => `M${arrow * 42} 296l12 11l-12 11`).join("")} fill="none" stroke="#35d0ff" strokeWidth="6" strokeLinejoin="round" />
    {goal && <Goal />}
    <Lawn light="#4fc04a" dark="#2f9a36" />
    <Markings />
    <Weather mood={mood} />
  </Scenery>
);

interface GroundProps {
  mood: Mood;
  goal?: boolean | undefined;
}

const GROUNDS = [WasteGround, TownPitch, Academy, Centre] as const;

/** A pitch as good as the player deserves. */
export function Ground({ tier, mood = "day", goal }: { tier: Tier; mood?: Mood; goal?: boolean }) {
  const Chosen = GROUNDS[tier];
  return <Chosen mood={mood} goal={goal} />;
}

/** Heads, drawn with one stroke each. */
const Crowd = ({ rows, top, every }: { rows: number; top: number; every: number }) => times(4).map((color) => (
  <path
    key={color}
    d={times(rows * 20).filter((seat) => (seat * 7 + Math.floor(seat / 20) * 3) % 4 === color).map((seat) => `M${(seat % 20) * 40 + 20 + (Math.floor(seat / 20) % 2) * 14} ${top + Math.floor(seat / 20) * every}h.1`).join("")}
    stroke={["#f2c9a0", "#a5683f", "#ffe0bd", "#6b4226"][color]} strokeWidth="18" strokeLinecap="round"
  />
));

/** What goes by while the player runs, drawn twice in a row. 800 wide. */
const Allotments = () => (
  <>
    <path d="M0 330V250Q60 220 130 246Q200 214 280 244Q360 216 440 246Q540 214 620 242Q700 218 800 250V330Z" fill="#5d9a4a" stroke={INK} strokeWidth="4" />
    {[60, 420].map((x, index) => (
      <g key={x}>
        <Shape d={`M${x} 190H${x + 120}V330H${x}Z`} fill={index ? "#8fb5a0" : "#d9a05c"} shade={`M${x + 90} 190H${x + 122}V332H${x + 90}Z`} width={4} />
        <Shape d={`M${x - 14} 194L${x + 20} 156H${x + 136}L${x + 132} 194Z`} fill="#8b8f9c" width={4} />
        <Shape d={`M${x + 30} 240H${x + 74}V332H${x + 30}Z`} fill="#7a4a26" width={4} />
      </g>
    ))}
    {[250, 640].map((x, index) => (
      <g key={x}>
        <Shape d={`M${x} 256H${x + 62}L${x + 54} 334H${x + 8}Z`} fill={index ? "#3f8bff" : "#3f9a28"} width={4} />
        <Shape d={`M${x - 8} 242H${x + 68}V258H${x - 8}Z`} fill={index ? "#3f8bff" : "#3f9a28"} width={4} />
      </g>
    ))}
    <path d={times(21).map((post) => `M${post * 40} 276V332`).join("") + "M0 288H800M0 312H800"} stroke="#6e4520" strokeWidth="5" />
  </>
);

const Gallery = ({ top, seats, people = false }: { top: string; seats: string; people?: boolean }) => (
  <>
    <Shape d="M0 84H800V330H0Z" fill="#5d7188" width={4} />
    {times(4).map((row) => (
      <g key={row}>
        <path d={`M0 ${140 + row * 44}H800`} stroke="#3c4a60" strokeWidth="6" />
        {times(20).map((seat) => <rect key={seat} x={seat * 40 + 6} y={114 + row * 44} width="28" height="24" rx="6" fill={seats} stroke={INK} strokeWidth="3" />)}
      </g>
    ))}
    {people && <Crowd rows={4} top={112} every={44} />}
    {[120, 520].map((x) => <Shape key={x} d={`M${x} 60H${x + 12}V330H${x}Z`} fill="#eef2f8" width={4} />)}
    <Shape d="M0 20H800V70L0 62Z" fill={top} shade="M0 54H800V74H0Z" width={4} />
  </>
);

const Boards = () => (
  <>
    <Shape d="M0 290H800V332H0Z" fill="#101a33" width={4} />
    <path d={times(20).map((arrow) => `M${arrow * 40 + 8} 300l12 11l-12 11`).join("")} fill="none" stroke="#35d0ff" strokeWidth="6" strokeLinejoin="round" />
  </>
);

const LANES = [
  { sky: SKY.day, floor: "#b58c56", edge: "#5d9a4a", lines: null, Passing: Allotments },
  { sky: SKY.day, floor: "#c8553a", edge: "#3f9a28", lines: "#fff", Passing: Stand },
  { sky: "#a8dcff", floor: "#2f6fc0", edge: "#57b53a", lines: "#fff", Passing: () => <Gallery top="#2f5fa8" seats="#3f8bff" /> },
  { sky: SKY.night, floor: "#5a3fb8", edge: "#35d0ff", lines: "#fff", Passing: () => <><Gallery top="#eef2f8" seats="#31406b" people /><Boards /></> },
] as const;

/** Against the clock, elsewhere than where one runs for long. */
const SPRINTS = [
  LANES[0],
  { sky: SKY.dusk, floor: "#57b53a", edge: "#3f9a28", lines: "#fff", Passing: Stand },
  { sky: SKY.dusk, floor: "#c8553a", edge: "#3f9a28", lines: "#fff", Passing: () => <Gallery top="#a8323a" seats="#e8503a" /> },
  { sky: SKY.day, floor: "#2f8f4a", edge: "#35d0ff", lines: "#fff", Passing: () => <><Gallery top="#a8323a" seats="#ffcf33" people /><Boards /></> },
] as const;

/** Somewhere to run: what stands beside goes by without an end. */
export function Lane({ tier, sprint = false }: { tier: Tier; sprint?: boolean }) {
  const { sky, floor, edge, lines, Passing } = (sprint ? SPRINTS : LANES)[tier];
  return (
    <Scenery>
      <rect width="800" height="520" fill={sky} />
      <g className="passing-by"><Passing /><g transform="translate(800 0)"><Passing /></g></g>
      <Floor color={floor} edge={edge} />
      {lines
        ? <path d="M-10 352H810M-10 392H810M-10 448H810" stroke={lines} strokeWidth="6" />
        : <g className="passing-by"><path d={times(24).map((stone) => `M${stone * 67} ${372 + (stone * 37) % 110}q12-12 24 0`).join("")} fill="none" stroke="#8a6434" strokeWidth="6" strokeLinecap="round" /></g>}
    </Scenery>
  );
}

/** Where people sit to watch. At first, nobody does. */
export function Stands({ tier }: { tier: Tier }) {
  if (tier === 0) {
    return (
      <Scenery>
        <Sky mood="day" />
        <path d="M-10 334V210Q100 160 210 200Q330 150 450 196Q580 156 690 200Q760 180 810 200V334Z" fill="#5d9a4a" stroke={INK} strokeWidth="4" />
        {times(3).map((row) => (
          <g key={row}>
            {times(6).map((pile) => <Shape key={pile} d={`M${pile * 150 - 30 + row * 24} ${206 + row * 48}h44v40h-44Z`} fill="#b5573c" width={4}><path d={`M0 ${220 + row * 48}H800M${pile * 150 - 8 + row * 24} 0V400`} stroke="#8a3c27" strokeWidth="3" /></Shape>)}
            <Shape d={`M-10 ${196 + row * 48}L400 ${192 + row * 48}L810 ${198 + row * 48}V${212 + row * 48}L400 ${206 + row * 48}L-10 ${210 + row * 48}Z`} fill={["#a5622f", "#c9803f", "#d9a05c"][row]!} width={4} />
          </g>
        ))}
        <Floor color="#9a7444" edge="#b58c56" />
        {[[240, 350], [420, 346], [590, 356], [90, 420]].map(([x, y]) => <path key={x} d={`M${x} ${y}l-10-20M${x} ${y}v-26M${x} ${y}l11-18`} stroke="#4f8f2e" strokeWidth="5" strokeLinecap="round" />)}
      </Scenery>
    );
  }
  const [seat, other, step] = ([["#3f8bff", "#ffcf33", "#a5b5c8"], ["#2f6fe0", "#2f6fe0", "#c4ccd8"], ["#7a1f3d", "#7a1f3d", "#31406b"]] as const)[tier - 1]!;
  return (
    <Scenery>
      <rect width="800" height="520" fill={tier === 3 ? SKY.night : SKY.day} />
      {times(4).map((row) => (
        <g key={row}>
          <path d={`M-10 ${74 + row * 66}H810V340H-10Z`} fill={step} stroke={INK} strokeWidth="4" />
          {row % 2 === 1 && <path d={`M-10 ${76 + row * 66}H810V${140 + row * 66}H-10Z`} fill={INK} opacity=".12" />}
          {times(14).map((place) => <Shape key={place} d={`M${place * 60 + (row % 2) * 30 - 20} ${116 + row * 66}V${86 + row * 66}Q${place * 60 + (row % 2) * 30} ${74 + row * 66} ${place * 60 + (row % 2) * 30 + 20} ${86 + row * 66}V${116 + row * 66}Z`} fill={row % 2 ? seat : other} width={3} />)}
          {tier === 3 && times(14).filter((place) => (place * 5 + row * 3) % 4 !== 0).map((place) => (
            <g key={place} transform={`translate(${place * 60 + (row % 2) * 30} ${104 + row * 66})`}>
              <path d="M-19 14V2Q0-12 19 2V14Z" fill={["#35d0ff", "#ffcf33", "#fff", "#8fd14f"][(place + row) % 4]} stroke={INK} strokeWidth="3" />
              <circle cy="-16" r="13" fill={["#f2c9a0", "#a5683f", "#ffe0bd"][(place * 2 + row) % 3]} stroke={INK} strokeWidth="3" />
            </g>
          ))}
        </g>
      ))}
      {tier >= 2 && <Shape d="M-10-10H810V44L400 58L-10 44Z" fill={tier === 3 ? "#eef2f8" : "#2f5fa8"} shade="M-10 34L400 48L810 34V60H-10Z" width={4} />}
      {tier === 2 && <Shape d="M372 74H428V332H372Z" fill="#dfe5ee" width={4}>{times(16).map((step) => <path key={step} d={`M372 ${86 + step * 16}H428`} stroke="#ffcf33" strokeWidth="4" />)}</Shape>}
      {tier === 3 && <path d={times(9).map((lamp) => `M${lamp * 100} 32h36`).join("")} stroke="#fffbd6" strokeWidth="9" strokeLinecap="round" />}
      <Floor color={["#8b8f9c", "#a5b5c8", "#3a4468"][tier - 1]!} edge={["#b4b8c4", "#dfe5ee", "#35d0ff"][tier - 1]!} />
      {tier === 3 && <path d="M260 350H540L600 522H200Z" fill="#5a6ba8" opacity=".5" />}
    </Scenery>
  );
}

/** Of the town, then of the club, then of those who measure everything. */
const Hoop = () => (
  <>
    <Shape d="M352 60H448V128H352Z" fill="#fff" width={5} /><path d="M380 84H420V114H380Z" fill="none" stroke="#e8413a" strokeWidth="5" />
    <path d="M376 130L384 162H416L424 130M388 130V162M400 130V162M412 130V162" fill="none" stroke="#fff" strokeWidth="3" /><path d="M372 130H428" stroke={INK} strokeWidth="11" strokeLinecap="round" /><path d="M372 130H428" stroke="#ff8a3d" strokeWidth="5" strokeLinecap="round" />
  </>
);

/** A hall for the tiers after the gymnasium of the school. */
export function Hall({ tier }: { tier: Exclude<Tier, 0> }) {
  if (tier === 1) {
    return (
      <Scenery>
        <rect width="800" height="520" fill="#f6eed8" />
        {times(6).map((pane) => <Shape key={pane} d={`M${pane * 136 - 6} 26H${pane * 136 + 112}V110H${pane * 136 - 6}Z`} fill="#a8dcff" light={`M${pane * 136 + 10} 26H${pane * 136 + 44}L${pane * 136 + 10} 110H${pane * 136 - 20}Z`} width={4}><path d={`M${pane * 136 + 53} 20V114`} stroke={INK} strokeWidth="4" /></Shape>)}
        <path d="M0 196H800V330H0Z" fill="#3f8f8a" /><path d="M0 196H800" stroke={INK} strokeWidth="4" /><path d="M0 214H800" stroke="#ffcf33" strokeWidth="10" />
        <Hoop />
        {[60, 640].map((x) => <g key={x}><Shape d={`M${x} 272H${x + 110}V332H${x}Z`} fill="#2f6fb5" shade={`M${x} 312H${x + 110}V334H${x}Z`} width={4} /><path d={`M${x} 292H${x + 110}M${x} 312H${x + 110}`} stroke={INK} strokeWidth="3" /></g>)}
        <Floor color="#d99a52" edge="#b5763a" />
        <path d="M-10 400H810" stroke="#fff" strokeWidth="7" opacity=".9" /><path d="M250 522Q250 430 400 430Q550 430 550 522" fill="none" stroke="#2f6fb5" strokeWidth="7" />
      </Scenery>
    );
  }
  if (tier === 2) {
    return (
      <Scenery>
        <rect width="800" height="520" fill="#e6ecf4" />
        <path d={times(5).map((lamp) => `M${lamp * 180 + 10} 34h110`).join("")} stroke={INK} strokeWidth="20" strokeLinecap="round" /><path d={times(5).map((lamp) => `M${lamp * 180 + 10} 34h110`).join("")} stroke="#fff" strokeWidth="12" strokeLinecap="round" />
        <path d="M0 84H800V104H0Z" fill="#2f5fa8" />
        {times(5).map((glass) => <Shape key={glass} d={`M${glass * 168 - 10} 122H${glass * 168 + 146}V330H${glass * 168 - 10}Z`} fill="#b9d8ec" light={`M${glass * 168 + 20} 122H${glass * 168 + 62}L${glass * 168 + 10} 330H${glass * 168 - 30}ZM${glass * 168 + 80} 122H${glass * 168 + 94}L${glass * 168 + 42} 330H${glass * 168 + 28}Z`} width={4} />)}
        {[20, 560].map((x) => (
          <g key={x}>
            <Shape d={`M${x} 258H${x + 220}V270H${x}ZM${x} 302H${x + 220}V314H${x}ZM${x + 6} 250H${x + 18}V332H${x + 6}ZM${x + 202} 250H${x + 214}V332H${x + 202}Z`} fill="#5b6780" width={3} />
            {times(8).map((weight) => { const at = x + 44 + (weight % 4) * 42; const y = 248 + Math.floor(weight / 4) * 44; return <g key={weight}><path d={`M${at - 9} ${y}H${at + 9}`} stroke={INK} strokeWidth="8" /><path d={`M${at - 11} ${y - 9}V${y + 9}M${at + 11} ${y - 9}V${y + 9}`} stroke={INK} strokeWidth="10" strokeLinecap="round" /></g>; })}
          </g>
        ))}
        <Floor color="#4a5f8a" edge="#35486e" />
        <path d="M250 372H550L610 520H190Z" fill="#3fae5a" stroke="#fff" strokeWidth="6" />
      </Scenery>
    );
  }
  return (
    <Scenery>
      <rect width="800" height="520" fill="#1a2547" />
      {times(8).map((panel) => <path key={panel} d={`M${panel * 104 - 8} 60H${panel * 104 + 88}V330H${panel * 104 - 8}Z`} fill={panel % 2 ? "#22305a" : "#273768"} stroke={INK} strokeWidth="3" />)}
      <path d="M-10 46H810M-10 300H810" stroke="#35d0ff" strokeWidth="9" />
      <path d="M-10 46H810M-10 300H810" stroke="#d6f6ff" strokeWidth="3" />
      <Shape d="M214 76H352V206H214Z" fill="#0c1428" width={5} />
      <path d="M262 96a11 11 0 1 1 .1 0M262 118V156M240 128H284M262 156L246 188M262 156L278 188" fill="none" stroke="#35d0ff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d="M262 128h.1M246 188h.1M284 128h.1" stroke="#ffcf33" strokeWidth="12" strokeLinecap="round" /><path d="M304 110H338M304 130H328M304 150H338M304 170H320" stroke="#8fe88a" strokeWidth="6" strokeLinecap="round" />
      <Shape d="M452 76H590V206H452Z" fill="#0c1428" width={5} />
      <path d="M464 150H488L498 108L512 184L524 132L532 150H578" fill="none" stroke="#ff5a7d" strokeWidth="6" strokeLinejoin="round" /><path d="M466 196H540" stroke="#8fe88a" strokeWidth="6" strokeLinecap="round" />
      {[40, 660].map((x) => <g key={x}><Shape d={`M${x} 120H${x + 100}V332H${x}Z`} fill="#eef2f8" shade={`M${x + 76} 120H${x + 102}V334H${x + 76}Z`} width={4} /><Shape d={`M${x + 16} 140H${x + 70}V190H${x + 16}Z`} fill="#35d0ff" width={4} /><path d={`M${x + 20} 220H${x + 66}M${x + 20} 244H${x + 66}`} stroke="#8b98b5" strokeWidth="7" strokeLinecap="round" /></g>)}
      <Floor color="#2f8f4a" edge="#35d0ff" />
      <path d="M200 522L292 350H508L600 522M246 436H554" fill="none" stroke="#d6f2e0" strokeWidth="6" />
    </Scenery>
  );
}

/** A place of its own at first, then a real pitch. */
export const pitchAfter = (First: () => ReactElement, mood: Mood) => ({ tier }: { tier: Tier }) => (tier === 0 ? <First /> : <Ground tier={tier} mood={mood} />);

/** The same, under a roof. */
export const hallAfter = (First: () => ReactElement) => ({ tier }: { tier: Tier }) => (tier === 0 ? <First /> : <Hall tier={tier} />);
