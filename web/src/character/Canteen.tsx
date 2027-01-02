/** The snack bar, from the chip van to the great restaurant. What matters is drawn between the shelves, and away from the top and the bottom, which a low window cuts. */
import type { ReactElement } from "react";
import type { Tier } from "../tiers.ts";
import { Group, INK, Shape } from "./ink.tsx";

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

const STAINS = [[232, 120, 9], [352, 92, 6], [360, 150, 10], [470, 176, 8], [600, 90, 7], [90, 110, 9], [700, 150, 8]] as const;

/** One after the other, from hook to hook. */
const Sausages = ({ from, count }: { from: number; count: number }) => times(count).map((index) => (
  <Group key={index} x={from + index * 30} y={74 + (index % 2) * 9} rotate={index % 2 === 0 ? 22 : -22}>
    <Shape d="M-13-6Q-19 0-13 6Q0 11 13 6Q19 0 13-6Q0-1-13-6Z" fill="#c8442f" width={3.5} />
  </Group>
));

const Sauce = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <Shape d="M-5-38L-2-54H2L5-38V-30H-5Z" fill={fill} width={3.5} />
    <Shape d="M-13-26Q-12-34 0-34Q12-34 13-26V0H-13Z" fill={fill} shade="M4-38H18V4H4Z" width={4}><path d="M-15-20H15V-10H-15Z" fill="#fff" /></Shape>
  </g>
);

/** The van behind the stand, which has not moved since its tyre burst. The gull is a regular. */
const ChipVan = () => (
  <>
    <rect width="800" height="260" fill="#a9c0cc" />
    <path d="M0 60Q60 40 120 62T250 58M560 40Q640 22 710 44T810 40" fill="none" stroke="#c3d5de" strokeWidth="18" strokeLinecap="round" />
    <path d="M0 200H800V260H0Z" fill="#6d6a66" /><path d="M0 200H800" stroke={INK} strokeWidth="4" />
    <path d="M30 236Q80 222 150 236Q90 250 30 236Z" fill="#8fa6b0" stroke={INK} strokeWidth="3" />
    <Shape d="M110 22Q110 4 130 4H690Q710 4 710 22V216H110Z" fill="#e0a92e" shade="M110 190H710V220H110Z" width={6}>
      <path d="M110 196q20-22 44-10q18-18 40 4l10 30H110ZM600 220q10-30 36-22q20-24 74-8v30Z" fill="#a8582a" />
    </Shape>
    <path d="M190 48H610V174H190Z" fill="#4a3b36" stroke={INK} strokeWidth="6" />
    <path d="M190 92H340M460 92H610" stroke={INK} strokeWidth="11" /><path d="M190 92H340M460 92H610" stroke="#8a6a4a" strokeWidth="5" />
    {[212, 244, 276, 484, 520, 556, 590].map((x, index) => <Shape key={x} d={`M${x - 12} 64H${x + 12}V88H${x - 12}Z`} fill={["#8fa07a", "#c96a5a", "#b9a77c"][index % 3]!} width={3.5}><path d={`M${x - 14} 72H${x + 14}V80H${x - 14}Z`} fill="#f4ead0" /></Shape>)}
    {/* The fryer: what floats in it was never identified. */}
    <path d="M214 134q-8-10 0-18t0-18M250 130q-8-10 0-18t0-16M284 134q-8-10 0-18t0-18" fill="none" stroke="#cfd6d8" strokeWidth="5" strokeLinecap="round" opacity=".7" />
    <Shape d="M198 136H306V180H198Z" fill="#8b98a5" shade="M280 130H310V184H280Z" width={4}><path d="M206 136H298V150H206Z" fill="#8a5a1e" /></Shape>
    {[216, 232, 250, 268, 282].map((x, index) => <path key={x} d={`M${x} 148l${index % 2 ? 9 : -7}-24`} stroke={INK} strokeWidth="12" />)}
    {[216, 232, 250, 268, 282].map((x, index) => <path key={x} d={`M${x} 147l${index % 2 ? 9 : -7}-22`} stroke="#ffcf33" strokeWidth="6" />)}
    <Sauce x={492} y={176} fill="#e8413a" /><Sauce x={526} y={176} fill="#ffcf33" />
    <g transform="translate(580 174)">
      <path d="M-6-4V6M8-4V6" stroke="#ff8a3d" strokeWidth="5" />
      <Shape d="M-34-22Q-10-16 0-34Q-2-58 14-58Q30-58 28-38Q28-6 4-2Q-16 0-34-22Z" fill="#fff" shade="M-36-18Q0 0 30-20V4H-36Z" width={4} />
      <circle cx="18" cy="-46" r="3.5" fill={INK} /><path d="M26-46L42-40L26-36Z" fill="#ff8a3d" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M36-52L42-28" stroke={INK} strokeWidth="9" /><path d="M36-51L41-29" stroke="#ffcf33" strokeWidth="5" />
    </g>
    <path d="M178 172H622V186H178Z" fill="#c3cfde" stroke={INK} strokeWidth="4" />
    {times(12).map((stripe) => <path key={stripe} d={`M${160 + stripe * 40}-10H${200 + stripe * 40}V${stripe === 8 ? 62 : 46}L${180 + stripe * 40} ${stripe === 8 ? 48 : 56}L${160 + stripe * 40} 46Z`} fill={stripe % 2 === 0 ? "#b5573f" : "#d9ceb0"} stroke={INK} strokeWidth="4" strokeLinejoin="round" />)}
  </>
);

/** Tiles that nobody has wiped, a menu with one dish left, and a pan that should be watched. */
const SnackBar = () => (
  <>
    <rect width="800" height="260" fill="#f4dfae" />
    <path d={`${times(21).map((column) => `M${column * 40} 0V200`).join("")}${times(6).map((row) => `M0 ${row * 40}H800`).join("")}`} stroke="#d2b47a" strokeWidth="3" />
    {STAINS.map(([x, y, size]) => <path key={x} d={`M${x - size} ${y}q${size}-${size * 1.6} ${size * 2} 0q-1 ${size} -${size * 0.5} ${size * 1.2}v${size * 1.6}q-3 4-6 0v-${size * 1.2}q-${size} 2-${size * 1.1}-${size * 1.6}Z`} fill="#c98f3a" opacity=".6" />)}
    <path d="M0 204H800V260H0Z" fill="#8a9aa8" />
    <path d="M0 204H800V216H0Z" fill="#c3cfde" stroke={INK} strokeWidth="4" />
    {/* What is on today. */}
    <g transform="translate(206 92) rotate(-3)">
      <Shape d="M0 0H122V98H0Z" fill="#8a5a30" width={4} />
      <path d="M8 8H114V90H8Z" fill="#22382f" stroke={INK} strokeWidth="3" />
      <path d="M22 46L27 24M32 46V20M42 46L38 24M50 46L46 26M18 44H54L50 64H22Z" fill="none" stroke="#fff6dc" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M72 30H102M72 42H94M72 54H100M20 76H56M70 76H100" stroke="#fff6dc" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M68 31L106 29M68 55L104 53M16 77L60 74" stroke="#ff7d6b" strokeWidth="4" strokeLinecap="round" />
    </g>
    {/* The hob. */}
    <g transform="translate(466 0)">
      <Shape d="M2 156H134V214H2Z" fill="#5d6b78" shade="M90 154H138V218H90Z" width={4} />
      {[24, 52, 80, 108].map((x) => <circle key={x} cx={x + 2} cy="186" r="7" fill="#dfe5ee" stroke={INK} strokeWidth="3.5" />)}
      <path d="M18 156Q22 140 30 148Q36 132 44 146Q52 134 58 148Q66 142 70 156Z" fill="#ff8a3d" stroke={INK} strokeWidth="3" />
      <Shape d="M10 118H80V146Q80 150 74 150H16Q10 150 10 146Z" fill="#c3cfde" shade="M58 114H84V154H58Z" width={4} />
      <Shape d="M4 112Q4 104 14 106Q20 94 32 102Q44 92 54 102Q68 94 74 105Q86 104 86 112Q88 122 80 120Q78 136 70 122H14Q4 124 4 112Z" fill="#8fd14f" width={4} />
      <circle cx="34" cy="111" r="5" fill="#fff" stroke={INK} strokeWidth="2.5" /><circle cx="55" cy="111" r="5" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <circle cx="35" cy="112" r="2" fill={INK} /><circle cx="54" cy="112" r="2" fill={INK} />
      <Shape d="M96 116H122V156H96Z" fill="#e8413a" shade="M112 112H126V160H112Z" width={4} />
      <Shape d="M102 100L106 88H112L116 100V116H102Z" fill="#e8413a" width={4} />
    </g>
    <Sausages from={222} count={5} />
    <Sausages from={472} count={5} />
    {times(20).map((stripe) => (
      <path key={stripe} d={`M${stripe * 40} -10H${stripe * 40 + 40}V46Q${stripe * 40 + 20} 66 ${stripe * 40} 46Z`} fill={stripe % 2 === 0 ? "#d8322f" : "#fff6dc"} stroke={INK} strokeWidth="4" />
    ))}
  </>
);

/** Checked cloths, a machine that makes real coffee, and a menu one may read. */
const Bistro = () => (
  <>
    <rect width="800" height="260" fill="#f3e3c4" />
    <path d="M0 126H800V204H0Z" fill="#3f7a5c" /><path d={times(17).map((plank) => `M${plank * 50} 130V204`).join("")} stroke="#316249" strokeWidth="3" /><path d="M0 126H800" stroke={INK} strokeWidth="9" /><path d="M0 126H800" stroke="#5b9a78" strokeWidth="4" />
    <path d="M0 204H800V260H0Z" fill="#a5622f" /><path d="M0 204H800" stroke={INK} strokeWidth="4" />
    {[252, 548].map((x) => (
      <g key={x}>
        <path d={`M${x} 0V28`} stroke={INK} strokeWidth="5" />
        <path d={`M${x - 24} 52L${x - 64} 126H${x + 64}L${x + 24} 52Z`} fill="#fff3b0" opacity=".55" />
        <Shape d={`M${x - 30} 52Q${x - 26} 26 ${x} 26Q${x + 26} 26 ${x + 30} 52Z`} fill="#c8442f" shade={`M${x + 6} 20H${x + 34}V56H${x + 6}Z`} width={4} />
      </g>
    ))}
    <Shape d="M210 66H296V122H210Z" fill="#8a5a30" width={4} /><path d="M217 73H289V115H217Z" fill="#22382f" stroke={INK} strokeWidth="3" />
    <path d="M226 84H252M264 84H280M226 95H246M264 95H280M226 106H254M264 106H280" stroke="#fff6dc" strokeWidth="3.5" strokeLinecap="round" />
    {/* A table for two. */}
    <path d="M260 184V226" stroke={INK} strokeWidth="12" />
    <Shape d="M196 162H324L334 206Q318 214 308 204Q292 216 276 204Q260 216 244 204Q228 216 212 204Q200 214 186 206Z" fill="#fff" width={4}>
      <path d={`${[200, 232, 264, 296].map((x) => `M${x} 158H${x + 16}V218H${x}Z`).join("")}M180 172H340V182H180ZM180 192H340V202H180Z`} fill="#e8413a" opacity=".75" />
    </Shape>
    <ellipse cx="238" cy="161" rx="26" ry="6" fill="#fff" stroke={INK} strokeWidth="4" /><path d="M222 157Q226 142 238 146Q252 140 254 157Z" fill="#8fd14f" stroke={INK} strokeWidth="3.5" /><circle cx="240" cy="151" r="4" fill="#e8413a" />
    <Shape d="M284 128H294V138Q302 142 302 150V162H276V150Q276 142 284 138Z" fill="#3fae5a" shade="M292 124H306V166H292Z" width={4} />
    {/* The coffee machine. */}
    <path d="M462 204V176H634V204Z" fill="#6b3f1f" stroke={INK} strokeWidth="4" /><path d="M454 172H642V182H454Z" fill="#d9a35c" stroke={INK} strokeWidth="4" />
    <Shape d="M482 96Q482 88 490 88H584Q592 88 592 96V172H482Z" fill="#dfe5ee" shade="M566 84H596V176H566Z" width={4}><path d="M480 102H596V112H480Z" fill="#c8442f" /></Shape>
    <path d="M494 132H580V166H494Z" fill="#3a4356" stroke={INK} strokeWidth="3.5" />
    {[514, 558].map((x) => <g key={x}><path d={`M${x - 10} 132H${x + 10}V140H${x - 10}Z`} fill="#dfe5ee" stroke={INK} strokeWidth="3" /><path d={`M${x - 9} 150H${x + 9}V164H${x - 9}Z`} fill="#fff" stroke={INK} strokeWidth="3" /></g>)}
    {[502, 524, 546, 568].map((x) => <path key={x} d={`M${x - 8} 74H${x + 8}L${x + 6} 88H${x - 6}Z`} fill="#fff" stroke={INK} strokeWidth="3.5" />)}
    <Shape d="M606 146H630V172H606Z" fill="#dff3ff" width={4} /><path d="M610 152q8-6 16 0v16h-16Z" fill="#c98f3a" />
  </>
);

/** Three months of waiting for a table, and a pea in a frame. */
const Restaurant = () => (
  <>
    <rect width="800" height="260" fill="#5b1f33" />
    {times(7).map((panel) => <path key={panel} d={`M${panel * 130 - 42} 30H${panel * 130 + 62}V180H${panel * 130 - 42}Z`} fill="#6c2740" stroke="#8a3a55" strokeWidth="4" />)}
    <path d="M0 204H800V260H0Z" fill="#33203a" /><path d="M0 200H800" stroke={INK} strokeWidth="11" /><path d="M0 200H800" stroke="#ffcf33" strokeWidth="4" />
    {/* The chandeliers. */}
    {[262, 540].map((x) => (
      <g key={x} transform={`translate(${x} 22)`}>
        <circle cy="44" r="52" fill="#fff3b0" opacity=".16" />
        <path d="M0-30V58M-38 40Q-34 62 0 58Q34 62 38 40M-20 42Q-16 56 0 58Q16 56 20 42" fill="none" stroke={INK} strokeWidth="9" /><path d="M0-30V58M-38 40Q-34 62 0 58Q34 62 38 40M-20 42Q-16 56 0 58Q16 56 20 42" fill="none" stroke="#ffcf33" strokeWidth="4" />
        {[-38, -20, 20, 38].map((side) => <g key={side}><path d={`M${side - 4} 28H${side + 4}V42H${side - 4}Z`} fill="#fff" stroke={INK} strokeWidth="3" /><path d={`M${side} 14Q${side + 7} 24 ${side} 28Q${side - 7} 24 ${side} 14Z`} fill="#ffcf33" stroke={INK} strokeWidth="2.5" /></g>)}
        <path d="M-7 64L0 58L7 64L0 78Z" fill="#dff3ff" stroke={INK} strokeWidth="3" />
      </g>
    ))}
    <g transform="translate(-20 12)"><Shape d="M554 88H632V146H554Z" fill="#ffcf33" shade="M612 84H636V150H612Z" width={4} /><path d="M564 98H622V136H564Z" fill="#f4ead0" stroke={INK} strokeWidth="3" /><circle cx="593" cy="117" r="7" fill="#6fbf3a" stroke={INK} strokeWidth="3" /></g>
    {/* Under the bell, the same pea. */}
    <Shape d="M186 158H336L346 262H176Z" fill="#fff" shade="M300 150H350V262H306Z" width={4}><path d="M214 176L206 262M252 176V262M290 176L296 262" stroke="#cfd7e2" strokeWidth="5" /></Shape>
    <Shape d="M198 152Q198 102 242 102Q286 102 286 152Z" fill="#dfe5ee" shade="M256 96H292V156H262Z" light="M212 144Q212 118 232 112L236 118Q222 126 222 144Z" width={4} />
    <circle cx="242" cy="98" r="6" fill="#ffcf33" stroke={INK} strokeWidth="3.5" /><path d="M188 152H296V160H188Z" fill="#c3cfde" stroke={INK} strokeWidth="4" />
    <path d="M316 124V158M304 158H328" stroke={INK} strokeWidth="6" /><path d="M306 92H326Q328 124 316 124Q304 124 306 92Z" fill="#dff3ff" stroke={INK} strokeWidth="4" /><path d="M308 106H324Q322 120 316 120Q310 120 308 106Z" fill="#ffcf33" />
    <Shape d="M466 168H640L648 262H458Z" fill="#fff" shade="M604 160H652V262H610Z" width={4}><path d="M500 184L494 262M552 184V262M604 184L610 262" stroke="#cfd7e2" strokeWidth="5" /></Shape>
    <Shape d="M478 128H532L524 168H486Z" fill="#c3cfde" shade="M512 124H536V172H512Z" width={4} /><path d="M476 126H534" stroke={INK} strokeWidth="10" /><path d="M476 126H534" stroke="#ffcf33" strokeWidth="4" />
    <Shape d="M498 122V104L502 86H512L516 104V122Z" fill="#2c6b45" width={4}><path d="M494 84H520V98H494Z" fill="#ffcf33" /></Shape>
  </>
);

const PLACES: readonly (() => ReactElement)[] = [ChipVan, SnackBar, Bistro, Restaurant];

export function Canteen({ tier }: { tier: Tier }) {
  const Chosen = PLACES[tier]!;
  return <svg className="scenery" viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Chosen /></svg>;
}
