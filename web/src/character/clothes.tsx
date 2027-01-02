/** What the people of the game wear to work. Clothes are drawn in the space of the body: neck at 0,0. Nothing of it can be bought. */
import type { ReactNode } from "react";
import { Group, INK, Ink, Shape, usePaint } from "./ink.tsx";

const TORSO = "M-56 12C-34 4 -24 0 -20 -12L20 -12C24 0 34 4 56 12C64 50 62 110 68 158C40 170 -40 170 -68 158C-62 110 -64 50 -56 12Z";
const SLEEVE = "M-52 10C-84 16 -100 60 -102 152C-94 160 -76 160 -70 152C-68 120 -62 90 -46 60Z";
const TROUSERS = "M-64 140H64L62 264H12L0 186L-12 264H-62Z";

const Sides = ({ children }: { children: ReactNode }) => <>{children}<Group flip>{children}</Group></>;

/** Long sleeves and trousers, in the space of the body: neck at 0,0. */
export function Suit({ fill, trousers = fill, seam, children }: { fill: string; trousers?: string; seam?: string; children: ReactNode }) {
  return (
    <>
      <Shape d={TROUSERS} fill={trousers} shade="M34 130H80V270H40ZM-20 130H0V270H-22Z">
        {seam && <path d="M-60 140L-56 264M60 140L56 264" stroke={seam} strokeWidth="9" />}
      </Shape>
      <Sides>
        <Shape d={SLEEVE} fill={fill} shade="M-76 30C-84 80 -84 120 -82 170H-40V30Z">
          {seam && <path d="M-60 12C-90 30 -96 90 -97 160" fill="none" stroke={seam} strokeWidth="8" />}
        </Shape>
      </Sides>
      <Shape d={TORSO} fill={fill} shade="M34 0C46 50 26 100 38 172H84V0Z" light="M-48 20C-52 60 -52 90 -54 130H-44C-42 90 -40 50 -36 16Z" lightOpacity={0.2}>
        {children}
      </Shape>
    </>
  );
}

export const Tracksuit = ({ fill, stripe }: { fill: string; stripe: string }) => (
  <>
    <Suit fill={fill} seam={stripe}>
      <path d="M-80 66L0 92L80 66V84L0 110L-80 84Z" fill={stripe} />
      <path d="M0 0V172" stroke={INK} strokeWidth="5" strokeDasharray="7 4" />
    </Suit>
    <Shape d="M-26 -14C-10 6 10 6 26 -14L34 2C16 24 -16 24 -34 2Z" fill={stripe} width={4} />
  </>
);

/** Polished, over the muddy boots of the players. */
export const Shoes = ({ fill }: { fill: string }) => (
  <Sides>
    <Group x={-38} y={270}>
      <Shape d="M-14 -22L15 -22C20 -12 18 0 18 15L-46 15C-50 2 -42 -7 -28 -9C-20 -11 -16 -14 -14 -22Z" fill={fill} light="M-38 1C-32 -5 -24 -5 -18 -7L-20 -1Z" width={4.4} />
    </Group>
  </Sides>
);

/** Shirt, tie, waistcoat or not, and a jacket cut to measure. */
export const Jacket = ({ fill, trousers, lapel, shirt = "#fff", tie, waistcoat, stripes, pocket, double = false, shoes = "#23202e" }: {
  fill: string;
  trousers?: string;
  lapel: string;
  shirt?: string;
  tie?: string;
  waistcoat?: string;
  /** Thin lines down the cloth. */
  stripes?: string;
  /** The handkerchief. */
  pocket?: string;
  /** Two rows of buttons. */
  double?: boolean;
  shoes?: string;
}) => (
  <>
    <Shoes fill={shoes} />
    <Suit fill={fill} trousers={trousers}>
      {stripes && <path d="M-62 0V172M-50 0V172M-38 0V172M-26 0V172M-14 0V172M14 0V172M26 0V172M38 0V172M50 0V172M62 0V172" stroke={stripes} strokeWidth="2" />}
      <path d="M-28 -14H28L0 100Z" fill={shirt} stroke={INK} strokeWidth="5" />
      {waistcoat && <path d="M-22 34L0 62L22 34L0 104Z" fill={waistcoat} stroke={INK} strokeWidth="4" />}
      {tie && <path d={waistcoat ? "M-8 6H8L5 18L9 50L0 62L-9 50L-5 18Z" : "M-8 8H8L5 20L12 74L0 92L-12 74L-5 20Z"} fill={tie} stroke={INK} strokeWidth="4" />}
      <path d="M-28 -14L-46 30L-32 38L-36 50L0 104L36 50L32 38L46 30L28 -14L0 100Z" fill={lapel} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d={double ? "M0 102L14 172" : "M0 102V172"} stroke={INK} strokeWidth="5" />
      {(double ? [[-18, 118], [-16, 142], [22, 118], [26, 142]] : [[10, 120], [10, 142]]).map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="5" fill={INK} />)}
      {pocket && <path d="M28 66L34 54L40 64L46 52L50 66Z" fill={pocket} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />}
    </Suit>
  </>
);

/** The pass of the club. */
export const Lanyard = () => (
  <>
    <path d="M-28 2L0 82L28 2" fill="none" stroke="#e8413a" strokeWidth="6" />
    <Shape d="M-15 80H15V116H-15Z" fill="#fff" width={4}><path d="M-15 80H15V90H-15Z" fill="#1747b0" /></Shape>
  </>
);

/** Over a bald head: the parting of someone who owns a comb. */
export function Combed({ back = false }: { /** Without parting, all of it backwards. */ back?: boolean }) {
  const hair = usePaint()("hair");
  return (
    <Group x={160} y={194}>
      {back
        ? <Shape d="M-88 -26C-104 -96 -66 -138 0 -138C66 -138 104 -96 88 -26C84 -58 70 -84 46 -92Q0 -106 -46 -92C-70 -84 -84 -58 -88 -26Z" fill={hair} shade="M40 -150H110V-10H76C76 -70 66 -96 40 -104Z" />
        : <Shape d="M-88 -26C-100 -84 -80 -122 -44 -128C-10 -150 60 -146 82 -108C96 -84 94 -54 88 -26C84 -54 76 -72 62 -84C20 -78 -24 -84 -48 -104C-62 -88 -82 -66 -88 -26Z" fill={hair} shade="M44 -150H110V-10H78C78 -60 70 -80 44 -86Z" />}
      <Ink width={3} strokes={back
        ? [[-52, -96, -46, -120, -24, -132], [-18, -102, -14, -120, -4, -134], [18, -102, 18, -120, 14, -134], [52, -96, 50, -118, 34, -130]]
        : [[-44, -108, 0, -122, 58, -122], [-36, -100, 10, -104, 74, -104], [-50, -104, -50, -116, -40, -126]]}
      />
    </Group>
  );
}

export const Glasses = ({ frame = INK }: { frame?: string }) => (
  <>
    {([[INK, 10], [frame, 5]] as const).map(([stroke, width]) => (
      <path key={width} d="M88 152H150V176Q148 198 120 198Q90 198 88 176ZM170 152H232V176Q230 198 200 198Q172 198 170 176ZM150 164Q160 156 170 164M88 160L72 156M232 160L248 156" fill="#dff3ff" fillOpacity=".12" stroke={stroke} strokeWidth={width} strokeLinejoin="round" />
    ))}
  </>
);

/** What a cook wears where the food is good. */
export const Whites = ({ trim, scarf, double = false }: { /** Buttons and collar. */ trim: string; scarf: string; /** Two rows of buttons. */ double?: boolean }) => (
  <Suit fill="#fff" trousers="#3a4356">
    <path d={double ? "M-30 -14L-22 60L-14 172M30 -14L22 60L14 172" : "M0 0V172"} fill="none" stroke="#8b98b5" strokeWidth="4" />
    {(double ? [-26, 26] : [12]).flatMap((x) => [44, 76, 108, 140].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="6" fill={trim} stroke={INK} strokeWidth="3" />))}
    <path d="M-34 -14L-26 10L0 22L26 10L34 -14Z" fill={scarf} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M-6 18L-16 48L0 40L14 50L6 18Z" fill={scarf} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
  </Suit>
);

/** The hat of a cook: the better the food, the higher it stands. */
export const Toque = ({ tall = false, band = "#fff" }: { tall?: boolean; band?: string }) => (
  <Group x={160} y={194}>
    {tall
      ? <Shape d="M-74 -84L-82 -150C-112 -160 -98 -192 -66 -182C-50 -200 -20 -198 0 -186C20 -198 50 -200 66 -182C98 -192 112 -160 82 -150L74 -84Z" fill="#fff" shade="M34 -204H112V-80H40Z" width={5}><path d="M-44 -90L-50 -150M-14 -90L-16 -156M16 -90L18 -156M46 -90L52 -150" stroke="#b9c2d4" strokeWidth="5" strokeLinecap="round" /></Shape>
      : <Shape d="M-76 -84C-116 -96 -104 -146 -62 -138C-44 -164 44 -164 62 -138C104 -146 116 -96 76 -84Z" fill="#fff" shade="M36 -164H116V-80H46Z" width={5}><path d="M-34 -96L-38 -118M0 -96V-122M34 -96L38 -118" stroke="#b9c2d4" strokeWidth="5" strokeLinecap="round" /></Shape>}
    <Shape d="M-80 -92Q0 -106 80 -92V-66Q0 -80 -80 -66Z" fill={band} shade="M44 -110H90V-60H44Z" width={5} />
  </Group>
);
