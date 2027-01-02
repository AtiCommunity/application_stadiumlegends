/** The clothes shop, from the flea market to the avenue. What matters is drawn between the shelves, and away from the top and the bottom, which a low window cuts. */
import type { ReactElement } from "react";
import type { Tier } from "../tiers.ts";
import { INK, Shape } from "./ink.tsx";

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

const SHIRTS = [[206, "#e8413a", -4], [236, "#ffcf33", 3], [266, "#8fd14f", -2], [296, "#ff8a3d", 5], [326, "#b06be0", -3]] as const;

/** On its hanger. The price tag is longer than the sleeves. */
function Hung({ fill, rotate }: { fill: string; rotate: number }) {
  return (
    <g transform={`rotate(${rotate})`}>
      <path d="M0 14V4Q0-4 6-5" fill="none" stroke={INK} strokeWidth="3.5" />
      <Shape d="M-8 14Q0 20 8 14L26 24L32 46L20 50L18 42V82H-18V42L-20 50L-32 46L-26 24Z" fill={fill} shade="M4 10H36V86H4Z" width={4} />
    </g>
  );
}

const Spotlight = ({ x, lean }: { x: number; lean: number }) => (
  <g transform={`translate(${x} 46) rotate(${lean})`}>
    <path d="M-13 20L-58 190H58L13 20Z" fill="#fff3b0" opacity=".28" />
    <path d="M0-60V0" stroke={INK} strokeWidth="5" />
    <Shape d="M-10-4H10L16 20H-16Z" fill="#44505c" shade="M2-6H18V22H2Z" width={4} />
  </g>
);

/** The best offer of the year. */
const Offer = ({ x, y, rotate, fill, children }: { x: number; y: number; rotate: number; fill: string; children: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <Shape d="M0-27L8-17L20-21L20-8L33-4L24 5L30 17L17 17L12 28L1 20L-10 28L-15 17L-29 18L-24 5L-33-4L-20-8L-20-21L-8-17Z" fill={fill} width={4} />
    <text y="7" textAnchor="middle" fontSize="19" fontWeight="900" fill={fill === "#e8413a" ? "#fff" : INK}>{children}</text>
  </g>
);

/** Under a tarpaulin, on Sunday mornings. What did not sell goes back in the boxes. */
const FleaMarket = () => (
  <>
    <rect width="800" height="260" fill="#9ad4ff" />
    <path d="M-10 206V120Q80 90 170 112Q280 80 390 108Q520 78 640 110Q730 92 810 116V206Z" fill="#6fae5a" stroke={INK} strokeWidth="4" />
    {[40, 640].map((x) => <Shape key={x} d={`M${x} 196V120Q${x} 104 ${x + 18} 104H${x + 86}L${x + 118} 138V196Z`} fill="#fff" shade={`M${x} 168H${x + 122}V200H${x}Z`} width={4} />)}
    <path d="M0 196H800V260H0Z" fill="#b58c56" /><path d="M0 196H800" stroke={INK} strokeWidth="4" />
    <path d="M172 40V210M628 40V210" stroke={INK} strokeWidth="13" /><path d="M172 40V210M628 40V210" stroke="#a5622f" strokeWidth="6" />
    <Shape d="M130-10H670V54Q640 74 610 56Q580 76 550 58Q510 78 480 58Q440 78 400 58Q360 78 320 58Q290 76 250 58Q220 76 190 56Q160 74 130 54Z" fill="#3f8bff" shade="M130 38H670V80H130Z" width={4}>
      <path d="M210-10H290V80H210ZM370-10H450V80H370ZM530-10H610V80H530Z" fill="#fff" />
      <path d="M244 20l26 4l-4 22l-26-4Z" fill="#ffcf33" stroke={INK} strokeWidth="3" />
    </Shape>
    <path d="M172 88Q400 112 628 86" fill="none" stroke={INK} strokeWidth="4" />
    {([[212, "#b9a77c", -5], [262, "#8fa07a", 4], [522, "#b08a8a", -3], [576, "#9aa5b5", 6]] as const).map(([x, fill, rotate]) => <g key={x} transform={`translate(${x} 94) scale(.84)`}><Hung fill={fill} rotate={rotate} /></g>)}
    {([[206, 176, 74], [500, 172, 86]] as const).map(([x, y, width]) => (
      <g key={x}>
        <path d={`M${x + 8} ${y + 4}q10-26 24-10q10-22 26-4q12-16 14 14`} fill="#ff7ab8" stroke={INK} strokeWidth="4" />
        <Shape d={`M${x} ${y}H${x + width}L${x + width - 6} ${y + 46}H${x + 6}Z`} fill="#c99a62" shade={`M${x + width - 22} ${y - 4}H${x + width + 4}V${y + 50}H${x + width - 24}Z`} width={4}><path d={`M${x + width / 2 - 8} ${y}V${y + 20}H${x + width / 2 + 8}V${y}`} fill="#e9d3a0" /></Shape>
      </g>
    ))}
  </>
);

/** The shop of the town: a rail that bends, spotlights, and a fitting room that has been taken since Tuesday. */
const HighStreet = () => (
  <>
    <rect width="800" height="260" fill="#2f8f96" />
    {Array.from({ length: 20 }, (_, stripe) => <path key={stripe} d={`M${stripe * 40} 0h20v260h-20Z`} fill="#267d85" />)}
    <path d="M0 0H800V34H0Z" fill="#1b5b66" />
    <path d="M0 34H800" stroke={INK} strokeWidth="4" />
    <path d="M0 196H800V260H0Z" fill="#a5622f" />
    <path d="M0 196H800M0 226H800M90 196L70 226M260 196L250 226M430 196V226M610 196L620 226M180 226L160 260M350 226L345 260M520 226L526 260M700 226L720 260" stroke="#6f3d1a" strokeWidth="3" />
    <path d="M0 196H800" stroke={INK} strokeWidth="4" />
    <Spotlight x={268} lean={6} />
    <Spotlight x={400} lean={0} />
    <Spotlight x={532} lean={-6} />
    <path d="M186 84V206M346 84V206M170 208H202M330 208H362" stroke={INK} strokeWidth="11" strokeLinecap="round" />
    <path d="M186 84V206M346 84V206M170 208H202M330 208H362" stroke="#c3cfde" strokeWidth="4" strokeLinecap="round" />
    <path d="M176 82Q266 96 356 82" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" />
    <path d="M176 82Q266 96 356 82" fill="none" stroke="#dfe5ee" strokeWidth="4" strokeLinecap="round" />
    {SHIRTS.map(([x, fill, rotate]) => <g key={x} transform={`translate(${x} 92)`}><Hung fill={fill} rotate={rotate} /></g>)}
    <Shape d="M462 66H612V206H462Z" fill="#153f49" width={4} />
    {/* Whoever is in there has kept their socks on. */}
    <g transform="translate(484 176)">
      <Shape d="M0 0H13V24H24V32H0Z" fill="#f3c19a" width={3.5} />
      <Shape d="M28 2H41V24H52V32H28Z" fill="#f3c19a" width={3.5} />
      <Shape d="M0 10H13V24H24V32H0Z" fill="#fff" width={3.5} />
      <Shape d="M28 12H41V24H52V32H28Z" fill="#8fd14f" width={3.5} />
    </g>
    <Shape d="M468 72H606V180Q594 190 583 180Q571 190 560 180Q548 190 537 180Q525 190 514 180Q502 190 491 180Q479 190 468 180Z" fill="#d8322f" width={4}>
      <path d="M484 72V190M508 72V190M531 72V190M554 72V190M578 72V190" stroke="#9e1c22" strokeWidth="8" />
    </Shape>
    <path d="M456 68H618" stroke={INK} strokeWidth="13" strokeLinecap="round" /><path d="M456 68H618" stroke="#ffcf33" strokeWidth="5" strokeLinecap="round" />
    <Offer x={292} y={172} rotate={-12} fill="#ffcf33">-1%</Offer>
    <Offer x={514} y={122} rotate={10} fill="#e8413a">+9%</Offer>
  </>
);

/** On a body that never sends anything back. */
const Dummy = ({ shirt, band, metal }: { shirt: string; band: string; metal: string }) => (
  <>
    <path d="M0 62V104" stroke={INK} strokeWidth="11" /><path d="M0 62V104" stroke={metal} strokeWidth="5" />
    <Shape d="M-26 106Q-24 98 0 98Q24 98 26 106Z" fill={metal} width={4} />
    <Shape d="M-9-14V-4H9V-14Q14-20 14-28A14 15 0 0 0-14-28Q-14-20-9-14Z" fill={metal} width={4} />
    <Shape d="M-12-6Q0 4 12-6L32 4L42 32L28 38L24 28L22 66H-22L-24 28L-28 38L-42 32L-32 4Z" fill={shirt} shade="M8-10H46V70H10Z" width={4}><path d="M-44 20H44V34H-44Z" fill={band} /></Shape>
  </>
);

const Shoe = ({ fill }: { fill: string }) => (
  <>
    <Shape d="M-18-18H-4Q0-8 14-6Q22-4 22 4H-20Q-22-8-18-18Z" fill={fill} width={3.5} />
    <path d="M-14 4v5M-2 4v5M12 4v5" stroke={INK} strokeWidth="4" />
  </>
);

/** Two floors, a wall of boots, and someone who knows your size. */
const SportsStore = () => (
  <>
    <rect width="800" height="260" fill="#eef2f6" />
    <path d={times(9).map((slat) => `M0 ${50 + slat * 18}H800`).join("")} stroke="#cfd7e2" strokeWidth="3" />
    <path d="M0 0H800V34H0Z" fill="#2f5fa8" /><path d="M0 34H800" stroke={INK} strokeWidth="4" />
    <path d={times(6).map((lamp) => `M${lamp * 140 + 20} 18h70`).join("")} stroke="#fff" strokeWidth="9" strokeLinecap="round" />
    <path d="M0 204H800V260H0Z" fill="#d9b98a" /><path d="M0 204H800M140 204L90 260M330 204L310 260M470 204L490 260M660 204L710 260" stroke="#a88c62" strokeWidth="3" /><path d="M0 204H800" stroke={INK} strokeWidth="4" />
    {[0, 1, 2].map((row) => (
      <g key={row}>
        <Shape d={`M468 ${98 + row * 42}H632V${106 + row * 42}H468Z`} fill="#8b98b5" width={3.5} />
        {[492, 538, 584].map((x, index) => <g key={x} transform={`translate(${x + 10} ${88 + row * 42})`}><Shoe fill={["#e8413a", "#2f6fe0", "#ffcf33", "#23202e", "#3fae5a"][(row * 2 + index) % 5]!} /></g>)}
      </g>
    ))}
    <g transform="translate(222 104)"><Dummy shirt="#2f6fe0" band="#fff" metal="#c4ccd8" /></g>
    <g transform="translate(300 104)"><Dummy shirt="#e8413a" band="#ffcf33" metal="#c4ccd8" /></g>
  </>
);

/** Marble, a shirt under glass, and no price on anything. */
const Flagship = () => (
  <>
    <rect width="800" height="260" fill="#26305a" />
    {times(7).map((panel) => <path key={panel} d={`M${panel * 130 - 50} 40H${panel * 130 + 70}V204H${panel * 130 - 50}Z`} fill={panel % 2 ? "#2e3a6c" : "#222c54"} stroke={INK} strokeWidth="3" />)}
    <path d="M60 60Q90 110 50 190M330 50Q300 90 340 130M460 60Q490 120 450 170" fill="none" stroke="#5a6ba8" strokeWidth="3" />
    <path d="M0 0H800V32H0Z" fill="#16203f" /><path d="M0 34H800" stroke="#ffcf33" strokeWidth="7" /><path d="M0 34H800" stroke="#fff6c9" strokeWidth="2" />
    <path d="M0 204H800V260H0Z" fill="#eef2f8" /><path d="M220 206H300L270 260H170ZM520 206H552L580 260H536Z" fill="#c9d2e6" /><path d="M0 204H800" stroke={INK} strokeWidth="4" />
    {[256, 552].map((x) => <path key={x} d={`M${x - 12} 38L${x - 62} 204H${x + 62}L${x + 12} 38Z`} fill="#fff3b0" opacity=".2" />)}
    <Shape d="M196 64H316V200H196Z" fill="#16203f" width={6} /><path d="M204 72H308V192H204Z" fill="none" stroke="#ffcf33" strokeWidth="4" />
    <g transform="translate(256 82) scale(1.2)"><Hung fill="#ffcf33" rotate={0} /></g>
    <path d="M212 76H236L214 130Z" fill="#fff" opacity=".4" />
    <g transform="translate(508 104)"><Dummy shirt="#eef2f8" band="#ffcf33" metal="#8b98b5" /></g>
    <Shape d="M558 156H634V212H558Z" fill="#eef2f8" shade="M614 156H638V216H614Z" width={4} />
    <Shape d="M564 104H628V156H564Z" fill="#5a79b8" width={4}><path d="M566 104H588L570 156H556Z" fill="#fff" opacity=".35" /></Shape>
    <g transform="translate(594 146)"><Shoe fill="#ffcf33" /></g>
  </>
);

const SHOPS: readonly (() => ReactElement)[] = [FleaMarket, HighStreet, SportsStore, Flagship];

export function Boutique({ tier }: { tier: Tier }) {
  const Chosen = SHOPS[tier]!;
  return <svg className="scenery" viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Chosen /></svg>;
}
