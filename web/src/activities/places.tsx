/** Where the trainings and the jobs take place. The floor starts at 330: the player stands in front of it. Only 200 to 600 shows on a phone. */
import type { ReactNode } from "react";
import { Ink, INK, Shape } from "../character/ink.tsx";

const Scenery = ({ children }: { children: ReactNode }) => (
  <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{children}</svg>
);

const Floor = ({ color, edge = color }: { color: string; edge?: string }) => (
  <>
    <path d="M-10 330H810V530H-10Z" fill={color} />
    <path d="M-10 330H810V350H-10Z" fill={edge} />
    <path d="M-10 330H810" stroke={INK} strokeWidth="4" />
  </>
);

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

/** The edge of the town: blocks of flats, a fence, and grass that somebody mows. */
export const Outskirts = () => (
  <Scenery>
    <rect width="800" height="520" fill="#8fd0ff" />
    <circle cx="255" cy="90" r="38" fill="#ffe14d" stroke={INK} strokeWidth="4" />
    {[[20, 150, 130], [180, 190, 100], [310, 130, 110], [450, 180, 130], [620, 120, 140]].map(([x, top, width]) => (
      <g key={x}>
        <Shape d={`M${x} ${top}H${x! + width!}V340H${x}Z`} fill="#c9b6d6" shade={`M${x! + width! * 0.7} ${top}H${x! + width!}V340H${x! + width! * 0.7}Z`} width={4} />
        {times(6).map((window) => <rect key={window} x={x! + 18 + (window % 2) * (width! - 60)} y={top! + 20 + Math.floor(window / 2) * 42} width="24" height="22" fill={window === 3 ? "#ffe14d" : "#5f6f9a"} stroke={INK} strokeWidth="3" />)}
      </g>
    ))}
    <path d={times(41).map((post) => `M${post * 20} 282V332`).join("") + "M0 290H800M0 318H800"} stroke="#3c4a44" strokeWidth="4" />
    <Floor color="#3f9a28" edge="#57b53a" />
    <path d="M-10 420H810V470H-10Z" fill="#57b53a" />
  </Scenery>
);

/** A back street: bricks, a goal in chalk, and the washing of the neighbours. */
export const Backstreet = () => (
  <Scenery>
    <rect width="800" height="520" fill="#b5573c" />
    {times(14).map((row) => (
      <path key={row} d={`M0 ${row * 24}H800` + times(18).map((brick) => `M${brick * 48 + (row % 2) * 24} ${row * 24}V${row * 24 + 24}`).join("")} stroke="#8a3c27" strokeWidth="3" />
    ))}
    <path d="M236 332V170H590V332" fill="none" stroke="#fff6dc" strokeWidth="9" strokeDasharray="60 5" opacity=".85" />
    <path d="M0 60Q400 120 800 50" fill="none" stroke={INK} strokeWidth="3" />
    <Shape d="M232 86L292 94L288 160L268 158L264 120L254 158L232 154Z" fill="#3f8bff" width={4} />
    <Shape d="M330 96L400 98L398 150L332 148Z" fill="#fff" width={4}><path d="M330 112H402V124H330Z" fill="#ff5a4d" /></Shape>
    <Shape d="M500 90L524 88L526 130L548 138L544 152L504 146Z" fill="#8fd14f" width={4} />
    <Shape d="M640 200H740V332H640Z" fill="#3c6e57" shade="M720 200H740V332H720Z" width={5} />
    <Shape d="M60 250H150L142 340H68Z" fill="#7f93a8" shade="M120 250H150L142 340H116Z" width={5} />
    <Shape d="M50 236H160V254H50Z" fill="#94a9bf" width={5} />
    <Floor color="#8b8f9c" edge="#b4b8c4" />
    <Ink strokes={[[240, 400, 262, 410, 300, 396], [470, 380, 500, 392, 520, 380], [380, 470, 410, 462, 450, 474]]} width={3} />
  </Scenery>
);

/** A training ground under the rain. */
export const Bog = () => (
  <Scenery>
    <rect width="800" height="520" fill="#6d7f99" />
    {[[250, 70, 1.3], [480, 50, 1.6], [90, 60, 1.2], [700, 80, 1.3]].map(([x, y, scale]) => (
      <path key={x} d="M-60 16C-84 16-82-8-60-8C-58-30-28-34-18-18C-6-40 34-34 34-10C60-16 72 14 48 16Z" transform={`translate(${x} ${y}) scale(${scale})`} fill="#4b5870" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    ))}
    <path d="M-10 334L90 250L170 300L300 236L430 306L560 244L680 300L810 240V340H-10Z" fill="#40584d" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <Floor color="#6e4520" edge="#94632f" />
    {[[260, 372, 62, 9], [520, 384, 80, 11], [90, 390, 70, 10], [700, 376, 64, 9], [390, 450, 120, 14]].map(([x, y, width, height]) => (
      <ellipse key={x} cx={x} cy={y} rx={width} ry={height} fill="#9fc4d8" stroke={INK} strokeWidth="3" />
    ))}
    <g className="rain">
      <path d={times(90).map((drop) => `M${(drop * 97) % 860 - 20} ${(drop * 211) % 1040 - 520}l-8 34`).join("")} stroke="#d7ecff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </g>
  </Scenery>
);

/** The gymnasium of the school, its wall bars and its clock that stopped. */
export const Gymnasium = () => (
  <Scenery>
    <rect width="800" height="520" fill="#f0d9a8" />
    <path d="M0 200H800V330H0Z" fill="#5aa79a" />
    <path d="M0 200H800" stroke={INK} strokeWidth="4" />
    {[30, 196, 470, 650].map((x) => (
      <g key={x}>
        <path d={times(9).map((bar) => `M${x} ${84 + bar * 26}H${x + 120}`).join("")} stroke={INK} strokeWidth="12" />
        <path d={times(9).map((bar) => `M${x} ${84 + bar * 26}H${x + 120}`).join("")} stroke="#d9a05c" strokeWidth="6" />
        <Shape d={`M${x - 8} 66H${x + 6}V330H${x - 8}ZM${x + 114} 66H${x + 128}V330H${x + 114}Z`} fill="#a5622f" width={4} />
      </g>
    ))}
    <circle cx="395" cy="96" r="40" fill="#fff" stroke={INK} strokeWidth="6" />
    <path d="M395 96V70M395 96L412 106" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <Floor color="#c9803f" edge="#a5622f" />
    <path d={times(12).map((plank) => `M${400 + (plank - 5.5) * 70} 350L${400 + (plank - 5.5) * 130} 520`).join("")} stroke="#a5622f" strokeWidth="3" />
    <path d="M-10 400H810" stroke="#fff" strokeWidth="7" opacity=".8" />
  </Scenery>
);

/** Drawn twice, one after the other, so that it can go by without an end. */
const Stand = () => (
  <>
    <Shape d="M0 110H800V330H0Z" fill="#7f93a8" width={4} />
    {times(4).map((row) => (
      <g key={row}>
        <path d={`M0 ${150 + row * 46}H800`} stroke="#5d7188" strokeWidth="6" />
        {times(20).map((seat) => <rect key={seat} x={seat * 40 + 8} y={128 + row * 46} width="24" height="20" rx="5" fill={(seat * 7 + row * 3) % 5 ? "#ff5a4d" : "#ffcf33"} stroke={INK} strokeWidth="3" />)}
      </g>
    ))}
    {[120, 520].map((x) => <Shape key={x} d={`M${x} 40H${x + 16}V330H${x}Z`} fill="#dfe5ee" width={4} />)}
    <Shape d="M0 24H800V54H0Z" fill="#1f7a53" width={4} />
  </>
);

/** The running track, in front of a stand that nobody has ever filled. */
export const Track = () => (
  <Scenery>
    <rect width="800" height="520" fill="#8fd0ff" />
    <g className="passing-by">
      <Stand />
      <g transform="translate(800 0)"><Stand /></g>
    </g>
    <Floor color="#c8553a" edge="#3f9a28" />
    <path d="M-10 352H810M-10 392H810M-10 448H810" stroke="#fff" strokeWidth="6" />
  </Scenery>
);

const Goal = ({ posts = "#fff" }: { posts?: string }) => (
  <>
    <path d={times(15).map((cord) => `M${230 + cord * 24} 190V336`).join("") + times(6).map((cord) => `M216 ${206 + cord * 24}H584`).join("")} stroke={posts} strokeWidth="2.5" opacity=".6" />
    <path d="M212 342V184H588V342" fill="none" stroke={INK} strokeWidth="18" strokeLinejoin="round" />
    <path d="M212 340V184H588V340" fill="none" stroke={posts} strokeWidth="10" strokeLinejoin="round" />
  </>
);

/** The pitch of the club on a quiet morning. */
export const Field = () => (
  <Scenery>
    <rect width="800" height="520" fill="#9ad4ff" />
    <path d="M-10 334V250Q60 200 130 246Q190 190 270 240Q340 196 420 244Q500 190 570 240Q640 200 700 244Q760 210 810 246V334Z" fill="#3c8f4a" stroke={INK} strokeWidth="4" />
    <Goal />
    <Floor color="#3f9a28" edge="#57b53a" />
    <path d="M-10 352H810M150 352L90 430H710L650 352" fill="none" stroke="#fff" strokeWidth="6" opacity=".85" />
  </Scenery>
);

/** The same one, long after the last bus. */
export const Night = () => (
  <Scenery>
    <rect width="800" height="520" fill="#141d47" />
    <path d={times(30).map((star) => `M${(star * 137) % 800} ${(star * 71) % 230}h.1`).join("")} stroke="#fff6c9" strokeWidth="6" strokeLinecap="round" />
    <Shape d="M560 50A46 46 0 1 0 590 120A38 38 0 1 1 560 50Z" fill="#fff6c9" width={4} />
    <path d="M-10 334V250Q60 200 130 246Q190 190 270 240Q340 196 420 244Q500 190 570 240Q640 200 700 244Q760 210 810 246V334Z" fill="#0c1230" />
    <Goal posts="#b9c3e6" />
    <Floor color="#1d4a33" edge="#265c3f" />
    <path d="M-10 352H810" stroke="#b9c3e6" strokeWidth="6" opacity=".6" />
  </Scenery>
);

/** Seats, and the few people who sit there all year round. */
export const Terraces = () => (
  <Scenery>
    <rect width="800" height="520" fill="#8fd0ff" />
    {times(4).map((row) => (
      <g key={row}>
        <path d={`M-10 ${74 + row * 66}H810V340H-10Z`} fill={row % 2 ? "#8ea0b5" : "#a5b5c8"} stroke={INK} strokeWidth="4" />
        {times(14).map((seat) => <Shape key={seat} d={`M${seat * 60 + (row % 2) * 30 - 20} ${116 + row * 66}V${86 + row * 66}Q${seat * 60 + (row % 2) * 30} ${74 + row * 66} ${seat * 60 + (row % 2) * 30 + 20} ${86 + row * 66}V${116 + row * 66}Z`} fill={row % 2 ? "#3f8bff" : "#ffcf33"} width={3} />)}
      </g>
    ))}
    <Floor color="#8b8f9c" edge="#b4b8c4" />
  </Scenery>
);

/** Where the shirts go round and round. */
export const Laundry = () => (
  <Scenery>
    <rect width="800" height="520" fill="#bfe3ee" />
    <path d={times(8).map((row) => `M0 ${row * 48}H800`).join("") + times(17).map((column) => `M${column * 48} 0V330`).join("")} stroke="#9ccbd9" strokeWidth="3" />
    {[40, 210, 460, 630].map((x, index) => (
      <g key={x}>
        <Shape d={`M${x} 170H${x + 136}V332H${x}Z`} fill="#fff" shade={`M${x + 106} 170H${x + 140}V332H${x + 106}Z`} width={5} />
        <path d={`M${x} 200H${x + 136}`} stroke={INK} strokeWidth="4" />
        <circle cx={x + 112} cy="185" r="6" fill="#ff5a4d" stroke={INK} strokeWidth="3" />
        <circle cx={x + 66} cy="264" r="44" fill="#dfe5ee" stroke={INK} strokeWidth="5" />
        <circle cx={x + 66} cy="264" r="32" fill="#6fb7d9" stroke={INK} strokeWidth="4" />
        <g transform={`translate(${x + 66} 264)`}><g className="do-spin"><path d="M-22 4Q-10-26 8-12Q28-4 16 16Q-4 28-22 4Z" fill={["#ff5a4d", "#3f8bff", "#8fd14f", "#ffcf33"][index]} stroke={INK} strokeWidth="3" /></g></g>
      </g>
    ))}
    <Floor color="#d9dee8" edge="#b4b8c4" />
  </Scenery>
);

/** Hooks, a bench, and a smell. */
export const ChangingRoom = () => (
  <Scenery>
    <rect width="800" height="520" fill="#e9e2cf" />
    <path d="M0 190H800V330H0Z" fill="#4f86c6" />
    <path d="M0 190H800M0 84H800" stroke={INK} strokeWidth="4" />
    <Shape d="M-10 70H810V92H-10Z" fill="#a5622f" width={4} />
    {[60, 250, 540, 720].map((x, index) => (
      <g key={x}>
        <path d={`M${x} 92V108`} stroke={INK} strokeWidth="6" />
        <Shape d={`M${x - 14} 106Q${x} 116 ${x + 14} 106L${x + 50} 130L${x + 38} 156L${x + 26} 148V226H${x - 26}V148L${x - 38} 156L${x - 50} 130Z`} fill={index % 2 ? "#fff" : "#ff5a4d"} shade={`M${x + 10} 100H${x + 54}V230H${x + 10}Z`} width={4} />
      </g>
    ))}
    <Shape d="M-10 284H810V304H-10Z" fill="#d9a05c" width={4} />
    <path d="M100 304V332M300 304V332M500 304V332M700 304V332" stroke={INK} strokeWidth="10" />
    <Floor color="#c9b48a" edge="#a8936a" />
  </Scenery>
);

/** Behind the counter of the snack bar. Nobody has read the notice. */
export const Galley = () => (
  <Scenery>
    <rect width="800" height="520" fill="#ffe2a0" />
    <path d={times(20).map((tile) => `M${tile * 40} 200V330`).join("") + "M0 232H800M0 265H800M0 298H800"} stroke="#e0b35c" strokeWidth="3" />
    <path d="M0 200H800" stroke={INK} strokeWidth="4" />
    {[40, 480].map((x) => (
      <g key={x}>
        <Shape d={`M${x} 140H${x + 280}V156H${x}Z`} fill="#a5622f" width={4} />
        {times(5).map((pot) => <Shape key={pot} d={`M${x + 12 + pot * 54} 140V${104 - (pot % 2) * 16}H${x + 46 + pot * 54}V140Z`} fill={["#e8413a", "#ffcf33", "#8fd14f", "#fff", "#ff8a3d"][pot]!} width={4} />)}
      </g>
    ))}
    <Shape d="M520 190H700V332H520Z" fill="#94a9bf" shade="M670 190H700V332H670Z" width={5} />
    <Shape d="M540 226H680V300H540Z" fill="#3a2a24" width={4}><path d="M540 290Q575 250 610 290Q645 250 680 290V304H540Z" fill="#ff8a3d" /></Shape>
    <Floor color="#b5573c" edge="#8a3c27" />
  </Scenery>
);

/** The eyes of all referees are tested here. In theory. */
export const Surgery = () => (
  <Scenery>
    <rect width="800" height="520" fill="#d6ecd2" />
    <path d="M0 220H800V330H0Z" fill="#8fbf9a" />
    <path d="M0 220H800" stroke={INK} strokeWidth="4" />
    <Shape d="M470 60H600V160H470Z" fill="#8ecbff" light="M470 60L530 60L490 160H470Z" width={6} />
    <Shape d="M640 110H780V330H640Z" fill="#fff" shade="M750 110H780V330H750Z" width={5} />
    {times(6).map((pair) => <path key={pair} d={`M${660 + (pair % 2) * 56} ${140 + Math.floor(pair / 2) * 56}a11 11 0 1 0 .1 0m11 11h6m11-11a11 11 0 1 0 .1 0`} fill="none" stroke={INK} strokeWidth="4" />)}
    <Floor color="#a5b5c8" edge="#8ea0b5" />
  </Scenery>
);

/** An office under the stand: the files of every defeat since the beginning. */
export const Study = () => (
  <Scenery>
    <rect width="800" height="520" fill="#c9a877" />
    <Shape d="M40 40H330V332H40ZM480 40H770V332H480Z" fill="#7a4a26" width={5} />
    {[56, 496].map((x) => times(4).map((shelf) => (
      <g key={`${x} ${shelf}`}>
        <path d={`M${x} ${52 + shelf * 70}h258v58h-258Z`} fill="#3a2416" stroke={INK} strokeWidth="4" />
        {times(9).map((file) => <Shape key={file} d={`M${x + 6 + file * 28} ${110 + shelf * 70}v${-40 - ((file * 5 + shelf) % 3) * 6}h24V${110 + shelf * 70}Z`} fill={["#ff5a4d", "#3f8bff", "#fff6dc", "#8fd14f", "#b06be0"][(file + shelf * 2) % 5]!} width={3} />)}
      </g>
    )))}
    <Shape d="M350 60H460V150H350Z" fill="#fff6dc" width={5}><Ink strokes={[[366, 84, 400, 80, 444, 84], [366, 104, 400, 100, 444, 104], [366, 124, 390, 120, 420, 124]]} /></Shape>
    <Floor color="#8a5a30" edge="#6e4520" />
  </Scenery>
);

const HOUSES = [["#ff8a3d", 150], ["#8fd14f", 190], ["#ffe2a0", 130], ["#b06be0", 180], ["#6fb7d9", 160]] as const;

const Houses = () => HOUSES.map(([color, top], house) => (
  <g key={color} transform={`translate(${house * 160} 0)`}>
    <Shape d={`M0 ${top}L80 ${top - 60}L160 ${top}Z`} fill="#8a3c27" width={4} />
    <Shape d={`M8 ${top}H152V332H8Z`} fill={color} shade={`M118 ${top}H152V332H118Z`} width={4} />
    <Shape d="M62 262H98V332H62Z" fill="#7a4a26" width={4} />
    <path d={`M24 ${top + 20}h34v34h-34ZM102 ${top + 20}h34v34h-34Z`} fill="#cfeaff" stroke={INK} strokeWidth="4" />
  </g>
));

/** The avenue of the last bus. */
export const Avenue = () => (
  <Scenery>
    <rect width="800" height="520" fill="#8fd0ff" />
    <g className="passing-by fast">
      <Houses />
      <g transform="translate(800 0)"><Houses /></g>
    </g>
    <Floor color="#6b7080" edge="#b4b8c4" />
    <g className="passing-by fast"><path d="M0 420H1600" stroke="#fff" strokeWidth="9" strokeDasharray="60 40" /></g>
  </Scenery>
);
