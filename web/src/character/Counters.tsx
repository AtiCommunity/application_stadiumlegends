/** Where the sellers stand. What matters is drawn between the shelves, and away from the top and the bottom, which a low window cuts. */
import { Group, INK, Shape } from "./ink.tsx";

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

/** The clothes shop: a rail that bends, spotlights, and a fitting room that has been taken since Tuesday. */
export function Boutique() {
  return (
    <svg className="scenery" viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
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
    </svg>
  );
}

const STAINS = [[232, 120, 9], [352, 92, 6], [360, 150, 10], [470, 176, 8], [600, 90, 7], [90, 110, 9], [700, 150, 8]] as const;

/** One after the other, from hook to hook. */
const Sausages = ({ from, count }: { from: number; count: number }) => Array.from({ length: count }, (_, index) => (
  <Group key={index} x={from + index * 30} y={74 + (index % 2) * 9} rotate={index % 2 === 0 ? 22 : -22}>
    <Shape d="M-13-6Q-19 0-13 6Q0 11 13 6Q19 0 13-6Q0-1-13-6Z" fill="#c8442f" width={3.5} />
  </Group>
));

/** The snack bar: tiles that nobody has wiped, a menu with one dish left, and a pan that should be watched. */
export function Canteen() {
  return (
    <svg className="scenery" viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="800" height="260" fill="#f4dfae" />
      <path d={`${Array.from({ length: 21 }, (_, column) => `M${column * 40} 0V200`).join("")}${Array.from({ length: 6 }, (_, row) => `M0 ${row * 40}H800`).join("")}`} stroke="#d2b47a" strokeWidth="3" />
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
      {Array.from({ length: 20 }, (_, stripe) => (
        <path key={stripe} d={`M${stripe * 40} -10H${stripe * 40 + 40}V46Q${stripe * 40 + 20} 66 ${stripe * 40} 46Z`} fill={stripe % 2 === 0 ? "#d8322f" : "#fff6dc"} stroke={INK} strokeWidth="4" />
      ))}
    </svg>
  );
}
