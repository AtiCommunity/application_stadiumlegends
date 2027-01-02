/** The rooms behind a pitch, from the shed to the top floor. The walls say how far the player has come, the furniture what the room is for. */
import type { ReactNode } from "react";
import { Ink, INK, Shape } from "../character/ink.tsx";
import type { Tier } from "../tiers.ts";
import { Floor, Scenery, times } from "./scenery.tsx";

/** Planks, damp, and a bulb. Something leaks. */
export const ShedWalls = () => (
  <>
    <rect width="800" height="520" fill="#a98a5e" />
    {times(14).map((plank) => <path key={plank} d={`M${plank * 60} 0H${plank * 60 + 60}V330H${plank * 60}Z`} fill={["#a98a5e", "#9c7d52", "#b5966a"][plank % 3]} stroke="#5e4526" strokeWidth="4" />)}
    <path d={times(14).map((plank) => `M${plank * 60 + 30} ${40 + (plank * 53) % 240}q8 12 0 26q-8-12 0-26`).join("")} fill="none" stroke="#6e5330" strokeWidth="3" />
    <path d="M150 0Q190 60 260 44Q300 90 350 34Q380 20 384 0ZM560 330Q590 270 650 286Q700 250 760 330Z" fill="#6e6a3c" opacity=".45" />
    <Shape d="M470 30L566 22L570 76L474 84Z" fill="#8b8f9c" width={4} /><path d="M480 40h.1M556 34h.1M560 66h.1M484 74h.1" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <path d="M400-4V54" stroke={INK} strokeWidth="5" /><circle cx="400" cy="74" r="70" fill="#ffe98a" opacity=".3" /><Shape d="M386 70A14 15 0 1 0 414 70L408 54H392Z" fill="#ffe98a" width={4} />
  </>
);

/** Flat, white and quiet. */
export const FineWalls = ({ accent }: { accent: string }) => (
  <>
    <rect width="800" height="520" fill="#eef2f6" />
    <path d={times(5).map((panel) => `M${panel * 200} 60V330`).join("") + "M0 60H800"} stroke="#c4ccd8" strokeWidth="4" />
    <path d="M0 232H800V256H0Z" fill={accent} /><path d="M0 232H800M0 256H800" stroke={INK} strokeWidth="3" />
    {[60, 300, 540].map((x) => <Shape key={x} d={`M${x} 16H${x + 200}V40H${x}Z`} fill="#fffbe0" width={4} />)}
  </>
);

/** Up above the stadium, at night, with the lights on. */
export const TopWalls = ({ accent }: { accent: string }) => (
  <>
    <rect width="800" height="520" fill="#26305a" />
    <Shape d="M70 50H730V226H70Z" fill="#0f1838" width={6}>
      <path d="M60 236V190Q400 96 740 190V236Z" fill="#3b4c86" /><path d="M60 190Q400 96 740 190" fill="none" stroke="#eef2f8" strokeWidth="7" />
      <path d="M200 236Q400 176 600 236Z" fill="#3fae5a" />
      <path d="M150 90L110 236H240ZM650 90L560 236H700Z" fill="#fffbd6" opacity=".25" />
      <path d="M130 84H170M630 84H670" stroke="#fffbd6" strokeWidth="12" strokeLinecap="round" />
      <path d={times(18).map((star) => `M${90 + (star * 139) % 620} ${62 + (star * 31) % 50}h.1`).join("")} stroke="#fff6c9" strokeWidth="4" strokeLinecap="round" />
    </Shape>
    <path d="M235 50V226M400 50V226M565 50V226" stroke={INK} strokeWidth="8" /><path d="M235 50V226M400 50V226M565 50V226" stroke="#8b98b5" strokeWidth="3" />
    <path d="M-10 24H810M-10 312H810" stroke={accent} strokeWidth="9" /><path d="M-10 24H810M-10 312H810" stroke="#fff" strokeWidth="2.5" />
  </>
);

/** `town`: the walls of the second tier, which depend on the room. */
function Room({ tier, accent, town, floor, children }: { tier: Tier; accent: string; town: ReactNode; floor: readonly [string, string]; children: ReactNode }) {
  const [color, edge] = ([["#8a6a42", "#6e5330"], floor, ["#c9b08a", "#a88c62"], ["#3a4468", accent]] as const)[tier]!;
  return (
    <Scenery>
      {tier === 0 ? <ShedWalls /> : tier === 1 ? town : tier === 2 ? <FineWalls accent={accent} /> : <TopWalls accent={accent} />}
      {children}
      <Floor color={color} edge={edge} />
      {tier === 0 && <path d={times(7).map((plank) => `M${plank * 140 - 20} 350V520`).join("") + "M-10 410H810M-10 470H810"} stroke="#5e4526" strokeWidth="3" />}
      {tier >= 2 && <path d="M250 352H330L290 520H190ZM480 352H510L530 520H486Z" fill="#fff" opacity=".18" />}
    </Scenery>
  );
}

interface RoomProps {
  tier: Tier;
}

/** Where the shirts go round and round. At first, by hand. */
export const Laundry = ({ tier }: RoomProps) => {
  const [body, glass] = ([["", ""], ["#fff", "#dfe5ee"], ["#c4ccd8", "#eef2f8"], ["#39456e", "#35d0ff"]] as const)[tier]!;
  return (
    <Room
      tier={tier} accent={tier === 3 ? "#35d0ff" : "#5cb5e2"} floor={["#d9dee8", "#b4b8c4"]}
      town={<><rect width="800" height="520" fill="#bfe3ee" /><path d={times(8).map((row) => `M0 ${row * 48}H800`).join("") + times(17).map((column) => `M${column * 48} 0V330`).join("")} stroke="#9ccbd9" strokeWidth="3" /></>}
    >
      {tier === 0 && (
        <>
          <path d="M0 120Q400 170 800 110" fill="none" stroke={INK} strokeWidth="4" />
          <Shape d="M236 142L296 148L292 214L270 212L266 176L256 212L234 210Z" fill="#3f8bff" width={4} /><Shape d="M480 146L552 140L556 206L484 212Z" fill="#fff" width={4}><path d="M470 170H560V188H470Z" fill="#ff5a4d" /></Shape>
          {[150, 470].map((x) => <g key={x}><Shape d={`M${x} 244H${x + 160}L${x + 142} 334H${x + 18}Z`} fill="#94a9bf" shade={`M${x + 120} 240H${x + 164}V338H${x + 108}Z`} width={5} /><path d={`M${x + 10} 246q18-26 36-6q14-30 40-6q20-24 36 4q18-10 28 8`} fill="#fff" stroke={INK} strokeWidth="4" /></g>)}
        </>
      )}
      {tier > 0 && [40, 210, 460, 630].map((x, index) => (
        <g key={x}>
          <Shape d={`M${x} 170H${x + 136}V332H${x}Z`} fill={body} shade={`M${x + 106} 170H${x + 140}V332H${x + 106}Z`} width={5} />
          <path d={`M${x} 200H${x + 136}`} stroke={INK} strokeWidth="4" />
          {tier === 1 ? <circle cx={x + 112} cy="185" r="6" fill="#ff5a4d" stroke={INK} strokeWidth="3" /> : <path d={`M${x + 84} 185H${x + 122}`} stroke={tier === 3 ? "#8fe88a" : "#2f5fa8"} strokeWidth="9" strokeLinecap="round" />}
          <circle cx={x + 66} cy="264" r="44" fill={glass} stroke={INK} strokeWidth="5" />
          <circle cx={x + 66} cy="264" r="32" fill={tier === 3 ? "#1a2547" : "#6fb7d9"} stroke={INK} strokeWidth="4" />
          <g transform={`translate(${x + 66} 264)`}><g className="do-spin"><path d="M-22 4Q-10-26 8-12Q28-4 16 16Q-4 28-22 4Z" fill={["#ff5a4d", "#3f8bff", "#8fd14f", "#ffcf33"][index]} stroke={INK} strokeWidth="3" /></g></g>
        </g>
      ))}
    </Room>
  );
};

/** Nails, hooks, then a locker with a light in it for each one. */
export const ChangingRoom = ({ tier }: RoomProps) => (
  <Room
    tier={tier} accent={tier === 3 ? "#ffcf33" : "#2f6fe0"} floor={["#c9b48a", "#a8936a"]}
    town={<><rect width="800" height="520" fill="#e9e2cf" /><path d="M0 190H800V330H0Z" fill="#4f86c6" /><path d="M0 190H800M0 84H800" stroke={INK} strokeWidth="4" /></>}
  >
    {tier < 2 && <Shape d="M-10 70H810V92H-10Z" fill={tier === 0 ? "#6e4520" : "#a5622f"} width={4} />}
    {tier >= 2 && times(6).map((locker) => (
      <g key={locker}>
        <Shape d={`M${locker * 134 + 2} 70H${locker * 134 + 128}V330H${locker * 134 + 2}Z`} fill={tier === 2 ? "#c9803f" : "#39456e"} shade={`M${locker * 134 + 104} 70H${locker * 134 + 130}V332H${locker * 134 + 104}Z`} width={4} />
        <Shape d={`M${locker * 134 + 14} 104H${locker * 134 + 116}V280H${locker * 134 + 14}Z`} fill={tier === 2 ? "#8a5a30" : "#16203f"} width={3.5} />
        <path d={`M${locker * 134 + 30} 88H${locker * 134 + 100}`} stroke={tier === 2 ? "#ffe9b8" : "#ffcf33"} strokeWidth="9" strokeLinecap="round" />
      </g>
    ))}
    {(tier < 2 ? [60, 250, 540, 720] : times(6).map((locker) => locker * 134 + 65)).map((x, index) => (
      <g key={x} transform={tier < 2 ? undefined : "translate(0 24)"}>
        <path d={`M${x} ${tier < 2 ? 92 : 84}V108`} stroke={INK} strokeWidth="6" />
        <Shape d={`M${x - 14} 106Q${x} 116 ${x + 14} 106L${x + 50} 130L${x + 38} 156L${x + 26} 148V226H${x - 26}V148L${x - 38} 156L${x - 50} 130Z`} fill={tier === 0 ? ["#b9a77c", "#8fa07a", "#b08a8a", "#9aa5b5"][index]! : tier >= 2 ? (tier === 2 ? "#fff" : "#eef2f8") : index % 2 ? "#fff" : "#ff5a4d"} shade={`M${x + 10} 100H${x + 54}V230H${x + 10}Z`} width={4}>
          {tier === 0 && <path d={`M${x - 10} 160l14 10l-10 12M${x + 12} 196l-16 8`} stroke="#5e4526" strokeWidth="7" fill="none" />}
          {tier >= 2 && <path d={`M${x - 60} 168H${x + 60}V188H${x - 60}Z`} fill={tier === 2 ? "#2f6fe0" : "#ffcf33"} />}
        </Shape>
      </g>
    ))}
    <Shape d="M-10 284H810V304H-10Z" fill={["#7a5a34", "#d9a05c", "#eef2f6", "#eef2f8"][tier]!} width={4} />
    <path d="M100 304V332M300 304V332M500 304V332M700 304V332" stroke={INK} strokeWidth="10" />
  </Room>
);

/** A stove and a pot, and one day a kitchen with a chef's name on it. */
export const Galley = ({ tier }: RoomProps) => (
  <Room
    tier={tier} accent={tier === 3 ? "#ff9d4a" : "#e8a03a"} floor={["#b5573c", "#8a3c27"]}
    town={<><rect width="800" height="520" fill="#ffe2a0" /><path d={times(20).map((tile) => `M${tile * 40} 200V330`).join("") + "M0 232H800M0 265H800M0 298H800"} stroke="#e0b35c" strokeWidth="3" /><path d="M0 200H800" stroke={INK} strokeWidth="4" /></>}
  >
    {[40, 480].map((x) => (
      <g key={x}>
        <Shape d={tier === 0 ? `M${x} 138L${x + 280} 146V160L${x} 152Z` : `M${x} 140H${x + 280}V156H${x}Z`} fill={["#6e4520", "#a5622f", "#c4ccd8", "#8b98b5"][tier]!} width={4} />
        {tier < 2
          ? times(tier === 0 ? 3 : 5).map((pot) => <Shape key={pot} d={`M${x + 12 + pot * 54} ${140 + (tier === 0 ? pot * 1.6 : 0)}V${104 - (pot % 2) * 16}H${x + 46 + pot * 54}V${140 + (tier === 0 ? pot * 1.6 : 0)}Z`} fill={(tier === 0 ? ["#8b8f9c", "#a5613f", "#7f93a8"] : ["#e8413a", "#ffcf33", "#8fd14f", "#fff", "#ff8a3d"])[pot]!} width={4} />)
          : times(5).map((pan) => <g key={pan} transform={`translate(${x + 30 + pan * 54} 156)`}><path d="M0 0V26" stroke={INK} strokeWidth="6" /><Shape d="M-22 26H22Q22 54 0 54Q-22 54-22 26Z" fill={tier === 2 ? "#d8793f" : "#ffcf33"} light="M-16 28H-8V48H-12Z" width={4} /></g>)}
      </g>
    ))}
    <Shape d="M520 210H700V332H520Z" fill={["#6e6a6a", "#94a9bf", "#dfe5ee", "#39456e"][tier]!} shade="M670 210H700V332H670Z" width={5} />
    <Shape d="M540 240H680V304H540Z" fill="#3a2a24" width={4}><path d="M540 294Q575 256 610 294Q645 256 680 294V306H540Z" fill="#ff8a3d" /></Shape>
    {tier >= 2 && <path d="M540 226H640" stroke={tier === 2 ? "#5b6780" : "#8fe88a"} strokeWidth="8" strokeLinecap="round" />}
    {tier === 0 && <><Shape d="M560 210V160H580V210Z" fill="#6e6a6a" width={4} /><path d="M524 300l14-10l-6 18" stroke={INK} strokeWidth="4" fill="none" /></>}
  </Room>
);

/** The eyes of all referees are tested here. In theory. */
export const Surgery = ({ tier }: RoomProps) => (
  <Room
    tier={tier} accent={tier === 3 ? "#35d0ff" : "#4fb08a"} floor={["#a5b5c8", "#8ea0b5"]}
    town={<><rect width="800" height="520" fill="#d6ecd2" /><path d="M0 220H800V330H0Z" fill="#8fbf9a" /><path d="M0 220H800" stroke={INK} strokeWidth="4" /><Shape d="M470 60H600V160H470Z" fill="#8ecbff" light="M470 60L530 60L490 160H470Z" width={6} /></>}
  >
    {tier === 3
      ? <><Shape d="M468 76H614V196H468Z" fill="#0c1428" width={6} /><ellipse cx="541" cy="136" rx="56" ry="32" fill="none" stroke="#35d0ff" strokeWidth="6" /><circle cx="541" cy="136" r="17" fill="none" stroke="#35d0ff" strokeWidth="6" /><circle cx="541" cy="136" r="6" fill="#ffcf33" /></>
      : tier === 2 && <Shape d="M470 76H600V176H470Z" fill="#fff" width={5}><path d="M480 126Q535 74 590 126Q535 178 480 126Z" fill="#8ecbff" stroke={INK} strokeWidth="4" /><circle cx="535" cy="126" r="14" fill={INK} /></Shape>}
    <Shape d="M640 110H780V330H640Z" fill={["#a5622f", "#fff", "#fff", "#39456e"][tier]!} shade="M750 110H780V330H750Z" width={5} />
    {times(6).map((pair) => <path key={pair} d={`M${660 + (pair % 2) * 56} ${140 + Math.floor(pair / 2) * 56}a11 11 0 1 0 .1 0m11 11h6m11-11a11 11 0 1 0 .1 0`} fill="none" stroke={tier === 3 ? "#35d0ff" : INK} strokeWidth="4" />)}
    {tier === 0 && <Shape d="M250 226H370V334H250Z" fill="#7a4a26" width={5}><path d="M250 262H370M250 298H370" stroke={INK} strokeWidth="4" /><path d="M310 244h.1M310 280h.1M310 316h.1" stroke="#ffcf33" strokeWidth="10" strokeLinecap="round" /></Shape>}
  </Room>
);

/** The files of every defeat since the beginning. They get better covers. */
export const Study = ({ tier }: RoomProps) => (
  <Room
    tier={tier} accent={tier === 3 ? "#ffcf33" : "#8a5a30"} floor={["#8a5a30", "#6e4520"]}
    town={<rect width="800" height="520" fill="#c9a877" />}
  >
    {[40, 480].map((x) => <Shape key={x} d={tier === 3 ? `M${x} 140H${x + 290}V332H${x}Z` : `M${x} 40H${x + 290}V332H${x}Z`} fill={["#8a6a42", "#7a4a26", "#fff", "#39456e"][tier]!} width={5} />)}
    {[56, 496].map((x) => times(4).filter((shelf) => tier < 3 || shelf > 1).map((shelf) => (
      <g key={`${x} ${shelf}`}>
        <path d={`M${x} ${52 + shelf * 70}h258v58h-258Z`} fill={["#4a3620", "#3a2416", "#d9dee8", "#16203f"][tier]} stroke={INK} strokeWidth="4" />
        {times(9).filter((file) => tier > 0 || (file * 3 + shelf) % 4 > 0).map((file) => (
          tier === 3 && (file + shelf) % 3 === 0
            ? <Shape key={file} d={`M${x + 8 + file * 28} ${70 + shelf * 70}h22q0 18-8 20v8h6v12h-18v-12h6v-8q-8-2-8-20Z`} fill="#ffcf33" width={3} />
            : <Shape key={file} d={`M${x + 6 + file * 28} ${110 + shelf * 70}v${-40 - (tier < 2 ? ((file * 5 + shelf) % 3) * 6 : 4)}h24V${110 + shelf * 70}Z`} fill={(tier === 0 ? ["#b08a5a", "#8fa07a", "#d9cba0", "#a5613f", "#8b8f9c"] : tier === 1 ? ["#ff5a4d", "#3f8bff", "#fff6dc", "#8fd14f", "#b06be0"] : tier === 2 ? ["#2f5fa8", "#2f5fa8", "#e8a03a", "#2f5fa8", "#2f5fa8"] : ["#7a1f3d", "#7a1f3d", "#31508f", "#7a1f3d", "#31508f"])[(file + shelf * 2) % 5]!} width={3} />
        ))}
      </g>
    )))}
    {tier < 3 && <Shape d="M350 60H460V150H350Z" fill="#fff6dc" width={5}><Ink strokes={[[366, 84, 400, 80, 444, 84], [366, 104, 400, 100, 444, 104], [366, 124, 390, 120, 420, 124]]} /></Shape>}
  </Room>
);
