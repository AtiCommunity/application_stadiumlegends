/** Where the trainings and the jobs take place. The floor starts at 330: the player stands in front of it. Only 200 to 600 shows on a phone. */
import { Ink, INK, Shape } from "../character/ink.tsx";
import { Floor, Scenery, times } from "./scenery.tsx";

/** The edge of the town: blocks of flats, a fence, and what is left of the grass. */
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
    {[[270, 372, 54, 9], [520, 398, 84, 12], [330, 470, 90, 13], [120, 440, 70, 11], [690, 460, 80, 12]].map(([x, y, width, height]) => <ellipse key={x} cx={x} cy={y} rx={width} ry={height} fill="#9a7444" />)}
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
