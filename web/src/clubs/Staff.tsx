/** The coach and the manager. A club that grows finds someone more serious: another person every ten levels, from the amateur in slippers to the professional. */
import type { ReactNode } from "react";
import type { Upgrade } from "../../../server/src/game/club.ts";
import type { Outfit } from "../../../server/src/game/gear.ts";
import type { Look } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Group, INK, Ink, Shape, usePaint } from "../character/ink.tsx";
import { stageOf } from "./stage.ts";

interface StaffProps {
  level: number;
  label: string;
  /** Absent: there is nothing to open. */
  onPress?: (() => void) | undefined;
}

/** One person: their face, gear from the shop, then clothes and objects of their own. */
interface Person {
  look: Look;
  outfit?: Outfit;
  costume?: ReactNode;
  holds?: ReactNode;
}

const TORSO = "M-56 12C-34 4 -24 0 -20 -12L20 -12C24 0 34 4 56 12C64 50 62 110 68 158C40 170 -40 170 -68 158C-62 110 -64 50 -56 12Z";
const SLEEVE = "M-52 10C-84 16 -100 60 -102 152C-94 160 -76 160 -70 152C-68 120 -62 90 -46 60Z";
const TROUSERS = "M-64 140H64L62 264H12L0 186L-12 264H-62Z";

const Sides = ({ children }: { children: ReactNode }) => <>{children}<Group flip>{children}</Group></>;

/** Long sleeves and trousers, in the space of the body: neck at 0,0. */
function Suit({ fill, trousers = fill, seam, children }: { fill: string; trousers?: string; seam?: string; children: ReactNode }) {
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

const Tracksuit = ({ fill, stripe }: { fill: string; stripe: string }) => (
  <>
    <Suit fill={fill} seam={stripe}>
      <path d="M-80 66L0 92L80 66V84L0 110L-80 84Z" fill={stripe} />
      <path d="M0 0V172" stroke={INK} strokeWidth="5" strokeDasharray="7 4" />
    </Suit>
    <Shape d="M-26 -14C-10 6 10 6 26 -14L34 2C16 24 -16 24 -34 2Z" fill={stripe} width={4} />
  </>
);

/** Round the neck, in the space of the body. */
const Whistle = ({ fill }: { fill: string }) => (
  <>
    <path d="M-30 4Q-14 50 0 62Q14 50 30 4" fill="none" stroke={INK} strokeWidth="6" />
    <Shape d="M-16 62H22V74H12A14 14 0 1 1 -16 74Z" fill={fill} width={4} />
  </>
);

const Cap = ({ fill, peak }: { fill: string; peak: string }) => (
  <Group x={160} y={98}>
    <Shape d="M-84 6C-84 -54 -46 -78 0 -78C46 -78 84 -54 84 6Q0 -18 -84 6Z" fill={fill} shade="M34 -84H94V12H46Z" light="M-66 -14C-62 -42 -44 -58 -22 -64L-26 -54C-44 -46 -54 -30 -56 -14Z" />
    <Shape d="M-96 8Q0 -28 96 8Q104 26 84 24Q0 -2 -84 24Q-104 26 -96 8Z" fill={peak} width={5} />
    <circle cy="-78" r="8" fill={peak} stroke={INK} strokeWidth="4" />
  </Group>
);

/** Held in the hand on the left of the picture. */
const Clipboard = () => (
  <Group x={84} y={414} rotate={-10}>
    <Shape d="M-34 -42H34V46H-34Z" fill="#a5622f" />
    <path d="M-26 -32H26V38H-26Z" fill="#fff" stroke={INK} strokeWidth="3" />
    <Shape d="M-14 -50H14V-34H-14Z" fill="#c4ccd8" width={4} />
    <path d="M-16 -18L-6 -8M-6 -18L-16 -8M4 20Q18 12 8 -6M12 0L7 -8L2 0" fill="none" stroke="#e8413a" strokeWidth="5" />
    <circle cx="-8" cy="22" r="6" fill="none" stroke="#1747b0" strokeWidth="4" />
  </Group>
);

const Ladle = () => (
  <Group x={96} y={424} rotate={-16}>
    <Shape d="M-5 -66H5V26H-5Z" fill="#c9803f" width={4} />
    <Shape d="M-20 -72H20Q18 -44 0 -44Q-18 -44 -20 -72Z" fill="#a5622f" width={4} />
  </Group>
);

/** Two tins and a string. */
const TinPhone = () => (
  <>
    <path d="M222 420Q286 470 300 380" fill="none" stroke={INK} strokeWidth="4" />
    <Group x={222} y={414} rotate={12}>
      <Shape d="M-15 -22H15V22H-15Z" fill="#c4ccd8" shade="M4 -26H20V26H4Z"><path d="M-20 -8H20V10H-20Z" fill="#e8413a" /></Shape>
    </Group>
  </>
);

/** Polished, over the muddy boots of the players. */
const Shoes = ({ fill }: { fill: string }) => (
  <Sides>
    <Group x={-38} y={270}>
      <Shape d="M-14 -22L15 -22C20 -12 18 0 18 15L-46 15C-50 2 -42 -7 -28 -9C-20 -11 -16 -14 -14 -22Z" fill={fill} light="M-38 1C-32 -5 -24 -5 -18 -7L-20 -1Z" width={4.4} />
    </Group>
  </Sides>
);

/** Shirt, tie, waistcoat or not, and a jacket cut to measure. */
const Jacket = ({ fill, trousers, lapel, shirt = "#fff", tie, waistcoat, stripes, pocket, double = false, shoes = "#23202e" }: {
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

/** A long coat, open on what is under it. `children`: what closes the neck. */
const Overcoat = ({ fill, lapel, suit, shirt, tie, children }: { fill: string; lapel: string; suit: string; shirt: string; tie?: string; children?: ReactNode }) => (
  <>
    <Shoes fill="#23202e" />
    <Suit fill={fill} trousers={suit}>{null}</Suit>
    <Shape d="M-56 12C-34 4 -24 0 -20 -12L20 -12C24 0 34 4 56 12C66 60 70 140 76 222L-76 222C-70 140 -66 60 -56 12Z" fill={fill} shade="M40 0C52 60 40 140 50 230H90V0Z">
      <path d="M-26 -14H26L20 226H-20Z" fill={suit} stroke={INK} strokeWidth="5" />
      <path d="M-24 -14H24L0 78Z" fill={shirt} stroke={INK} strokeWidth="4" />
      {tie && <path d="M-7 6H7L5 18L9 54L0 68L-9 54L-5 18Z" fill={tie} stroke={INK} strokeWidth="4" />}
      <path d="M-26 -14L-54 34L-38 44L-44 56L-20 120L-18 20ZM26 -14L54 34L38 44L44 56L20 120L18 20Z" fill={lapel} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M-58 150L-36 146M58 150L36 146" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </Shape>
    {children}
  </>
);

/** Quilted, down to the knees: for those who spend the winter by the pitch. */
const BenchCoat = () => (
  <>
    <Shoes fill="#23202e" />
    <Suit fill="#2b3350" trousers="#23262f">{null}</Suit>
    <Shape d="M-58 10C-34 4 -24 0 -20 -12L20 -12C24 0 34 4 58 10C70 60 74 140 76 214Q0 230 -76 214C-74 140 -70 60 -58 10Z" fill="#2b3350" shade="M38 0C50 60 40 140 48 230H90V0Z" light="M-52 20C-60 80 -62 140 -62 200H-52C-50 140 -48 70 -40 16Z" lightOpacity={0.18}>
      {[48, 86, 124, 162, 200].map((y) => <path key={y} d={`M-80 ${y}Q0 ${y + 14} 80 ${y}`} fill="none" stroke={INK} strokeWidth="4" />)}
      <path d="M0 -10V230" stroke="#c4ccd8" strokeWidth="5" />
    </Shape>
    <Shape d="M-36 -24Q0 -6 36 -24L40 8Q0 28 -40 8Z" fill="#3d4870" width={4} />
  </>
);

/** A fine jumper up to the chin, under a jacket. */
const RollNeck = ({ fill }: { fill: string }) => <Shape d="M-25 -22Q0 -10 25 -22V0Q0 14 -25 0Z" fill={fill} width={4} />;

const Scarf = ({ fill, edge }: { fill: string; edge: string }) => (
  <>
    <Shape d="M-8 14H20L26 92H-4Z" fill={fill} width={4}><path d="M-10 74H30V82H-10Z" fill={edge} /></Shape>
    <Shape d="M-38 -20Q0 -2 38 -20Q46 2 34 16Q0 32 -34 16Q-46 2 -38 -20Z" fill={fill} shade="M10 -24H50V30H16Z" width={4} />
  </>
);

/** The pass of the club. */
const Lanyard = () => (
  <>
    <path d="M-28 2L0 82L28 2" fill="none" stroke="#e8413a" strokeWidth="6" />
    <Shape d="M-15 80H15V116H-15Z" fill="#fff" width={4}><path d="M-15 80H15V90H-15Z" fill="#1747b0" /></Shape>
  </>
);

const Pearls = () => <path d="M-27 -4Q0 34 27 -4" fill="none" stroke="#fffdf2" strokeWidth="9" strokeDasharray="0.1 9" strokeLinecap="round" />;

/** Over a bald head: the parting of someone who owns a comb. */
function Combed({ back = false }: { /** Without parting, all of it backwards. */ back?: boolean }) {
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

const Glasses = ({ frame = INK }: { frame?: string }) => (
  <>
    {([[INK, 10], [frame, 5]] as const).map(([stroke, width]) => (
      <path key={width} d="M88 152H150V176Q148 198 120 198Q90 198 88 176ZM170 152H232V176Q230 198 200 198Q172 198 170 176ZM150 164Q160 156 170 164M88 160L72 156M232 160L248 156" fill="#dff3ff" fillOpacity=".12" stroke={stroke} strokeWidth={width} strokeLinejoin="round" />
    ))}
  </>
);

/** One ear only, as on the benches of the great. */
const Earpiece = () => (
  <>
    <path d="M70 190C60 24 260 24 250 190" fill="none" stroke={INK} strokeWidth="11" />
    <path d="M70 190C60 24 260 24 250 190" fill="none" stroke="#5b6780" strokeWidth="5" />
    <Shape d="M54 172H82V226H54Z" fill="#3a4152" light="M58 176H64V222H58Z" />
    <path d="M68 226Q74 282 112 280" fill="none" stroke={INK} strokeWidth="7" />
    <circle cx="116" cy="280" r="8" fill="#3a4152" stroke={INK} strokeWidth="4" />
  </>
);

const Tablet = () => (
  <Group x={88} y={412} rotate={-8}>
    <Shape d="M-32 -44H32V42H-32Z" fill="#23202e" />
    <path d="M-25 -36H25V30H-25Z" fill="#2c841c" stroke={INK} strokeWidth="3" />
    <path d="M-25 -3H25" stroke="#fff" strokeWidth="2.5" /><circle cy="-3" r="8" fill="none" stroke="#fff" strokeWidth="2.5" />
    <circle cx="-13" cy="-20" r="4" fill="#ffcf33" /><circle cx="12" cy="-24" r="4" fill="#ffcf33" /><circle cx="2" cy="16" r="4" fill="#ffcf33" />
  </Group>
);

const Ball = () => (
  <Group x={82} y={404}>
    <Shape d="M-31 0A31 31 0 1 1 31 0A31 31 0 1 1 -31 0Z" fill="#fff" shade="M8 -36H40V36H-10Q20 10 8 -36Z">
      <path d="M0 -12L12 -3L7 11H-7L-12 -3ZM-34 -8L-22 -18L-16 -32H-36ZM34 -8L22 -18L16 -32H36ZM-14 34L-18 22L-30 16V36ZM14 34L18 22L30 16V36Z" fill="#23202e" />
      <path d="M0 -12V-32M12 -3L26 -12M7 11L18 24M-7 11L-18 24M-12 -3L-26 -12" stroke={INK} strokeWidth="3" />
    </Shape>
  </Group>
);

const Stopwatch = () => (
  <>
    <path d="M104 428L84 440" stroke={INK} strokeWidth="6" />
    <Group x={82} y={432}>
      <Shape d="M-6 -30H6V-18H-6Z" fill="#c4ccd8" width={4} />
      <circle r="21" fill="#c4ccd8" stroke={INK} strokeWidth="5" /><circle r="13" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M0 0V-9M0 0L6 4" stroke="#e8413a" strokeWidth="3.5" strokeLinecap="round" />
    </Group>
  </>
);

/** The notes of a whole career, in leather. */
const Notebook = ({ fill }: { fill: string }) => (
  <Group x={88} y={420} rotate={-10}>
    <Shape d="M-24 -34H24V32H-24Z" fill={fill} light="M-16 -28H-10V26H-16Z" lightOpacity={0.25}><path d="M12 -36V36" stroke="#e8413a" strokeWidth="5" /></Shape>
  </Group>
);

/** In the other hand. */
const Phone = () => (
  <Group x={222} y={414} rotate={14}>
    <Shape d="M-14 -32H14V24H-14Z" fill="#23202e" />
    <path d="M-9 -26H9V16H-9Z" fill="#8ecbff" stroke={INK} strokeWidth="2.5" />
  </Group>
);

/** The first one that fitted in a bag. */
const BrickPhone = () => (
  <Group x={224} y={404} rotate={12}>
    <path d="M10 -38V-74" stroke={INK} strokeWidth="8" strokeLinecap="round" />
    <Shape d="M-18 -40H18V36H-18Z" fill="#8a8f9c" shade="M6 -44H24V40H6Z" />
    <path d="M-11 -32H11V-18H-11Z" fill="#8be04a" stroke={INK} strokeWidth="3" />
    {[-6, 6, 18].map((y) => <path key={y} d={`M-9 ${y}H-5M-2 ${y}H2M5 ${y}H9`} stroke={INK} strokeWidth="6" />)}
  </Group>
);

/** The accounts of the club. */
const Shoebox = () => (
  <Group x={226} y={420}>
    <circle cx="6" cy="-28" r="12" fill="#ffcf33" stroke={INK} strokeWidth="4" />
    <Shape d="M-38 -14H40V28H-38Z" fill="#c99a62" shade="M14 -18H46V32H14Z" />
    <Shape d="M-43 -22H45V-8H-43Z" fill="#e8413a" width={4} />
  </Group>
);

const Briefcase = ({ fill, clasp }: { fill: string; clasp: string }) => (
  <Group x={224} y={446}>
    <path d="M-12 -16V-28H12V-16" fill="none" stroke={INK} strokeWidth="7" />
    <Shape d="M-36 -18H36V32H-36Z" fill={fill} shade="M-40 10H40V36H-40Z"><path d="M-40 2H40" stroke={INK} strokeWidth="4" /></Shape>
    <Shape d="M-7 -4H7V10H-7Z" fill={clasp} width={4} />
  </Group>
);

/** What is signed goes in there. */
const Folder = ({ fill, paper = false }: { fill: string; /** Some of it sticks out. */ paper?: boolean }) => (
  <Group x={230} y={412} rotate={8}>
    {paper && <Shape d="M-22 -48H24V20H-22Z" fill="#fff" width={4} />}
    <Shape d="M-28 -40H28V38H-28Z" fill={fill} light="M-20 -32H-14V30H-20Z" lightOpacity={0.25}><path d="M-6 -24H18V-12H-6Z" fill="#fffdf2" stroke={INK} strokeWidth="3" /></Shape>
  </Group>
);

/** One per look, from level 0 to the last one. */
const COACHES: readonly Person[] = [
  // The cook of the snack bar, who was free on Saturday.
  { look: { skin: 1, head: 4, eyes: 4, nose: 2, mouth: 4, ears: 1, hair: 4, hairColor: 3, facialHair: 7 }, outfit: { head: "colander", shirt: "bin-bag", shorts: "curtain-shorts", boots: "rabbit-slippers" }, holds: <Ladle /> },
  { look: { skin: 3, head: 5, eyes: 1, nose: 4, mouth: 1, ears: 3, hair: 7, hairColor: 2, facialHair: 0 }, outfit: { head: "traffic-cone", shirt: "pyjama-top", shorts: "cardboard-shorts", boots: "flippers", gloves: "foam-finger" } },
  { look: { skin: 0, head: 1, eyes: 2, nose: 3, mouth: 2, ears: 0, hair: 8, hairColor: 0, facialHair: 2 }, outfit: { head: "bobble-hat", shirt: "itchy-jumper", shorts: "chewed-jeans", boots: "rain-boots" }, costume: <Whistle fill="#c9803f" /> },
  { look: { skin: 5, head: 0, eyes: 1, nose: 0, mouth: 1, ears: 0, hair: 5, hairColor: 1, facialHair: 6 }, outfit: { head: "propeller-cap", shirt: "holiday-shirt", socks: "odd-socks" }, costume: <Whistle fill="#c9803f" />, holds: <Clipboard /> },
  // The sports teacher.
  { look: { skin: 1, head: 2, eyes: 0, nose: 2, mouth: 0, ears: 0, hair: 1, hairColor: 4, facialHair: 4 }, costume: <><Tracksuit fill="#3f8f5a" stripe="#f4f1e6" /><Whistle fill="#c4ccd8" /></>, holds: <><Cap fill="#3f9a28" peak="#2c7a1c" /><Ball /></> },
  { look: { skin: 2, head: 3, eyes: 5, nose: 4, mouth: 0, ears: 0, hair: 9, hairColor: 1, facialHair: 0 }, costume: <><Tracksuit fill="#d8322c" stripe="#ffffff" /><Whistle fill="#c4ccd8" /></>, holds: <Clipboard /> },
  { look: { skin: 4, head: 2, eyes: 3, nose: 0, mouth: 0, ears: 2, hair: 1, hairColor: 1, facialHair: 7 }, costume: <><Tracksuit fill="#23479c" stripe="#8ecbff" /><Shoes fill="#eef2f8" /><Lanyard /></>, holds: <Stopwatch /> },
  { look: { skin: 0, head: 0, eyes: 0, nose: 5, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 7 }, costume: <BenchCoat />, holds: <><Earpiece /><Tablet /></> },
  { look: { skin: 5, head: 0, eyes: 5, nose: 2, mouth: 0, ears: 0, hair: 1, hairColor: 1, facialHair: 3 }, costume: <><Jacket fill="#6f7c92" trousers="#2b2f3b" lapel="#8492aa" shirt="#23202e" /><RollNeck fill="#23202e" /></>, holds: <Tablet /> },
  { look: { skin: 2, head: 1, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 1, hairColor: 1, facialHair: 0 }, costume: <Jacket fill="#22346b" lapel="#2e458c" tie="#b3261e" waistcoat="#2e458c" />, holds: <><Combed /><Notebook fill="#23202e" /></> },
  // They have won everything, and it does not show on their face.
  { look: { skin: 1, head: 0, eyes: 3, nose: 5, mouth: 0, ears: 0, hair: 1, hairColor: 4, facialHair: 0 }, costume: <Overcoat fill="#2c2f38" lapel="#3b3f4b" suit="#14161c" shirt="#fff" tie="#14161c"><Scarf fill="#b9c0cc" edge="#5b6780" /></Overcoat>, holds: <><Combed back /><Glasses frame="#c4ccd8" /><Notebook fill="#6b3a1e" /></> },
];

const MANAGERS: readonly Person[] = [
  { look: { skin: 1, head: 3, eyes: 1, nose: 5, mouth: 5, ears: 1, hair: 7, hairColor: 5, facialHair: 0 }, outfit: { shirt: "printed-tuxedo", shorts: "heart-boxers", socks: "holey-socks", boots: "rabbit-slippers" }, holds: <TinPhone /> },
  { look: { skin: 4, head: 4, eyes: 4, nose: 2, mouth: 1, ears: 0, hair: 8, hairColor: 6, facialHair: 0 }, outfit: { head: "paper-hat", shirt: "tin-cans", shorts: "cardboard-shorts", socks: "odd-socks", boots: "wooden-clogs" }, holds: <Shoebox /> },
  { look: { skin: 0, head: 5, eyes: 2, nose: 1, mouth: 2, ears: 3, hair: 4, hairColor: 2, facialHair: 6 }, outfit: { shirt: "holiday-shirt", shorts: "chewed-jeans", boots: "wooden-clogs", accessory: "office-tie" }, holds: <BrickPhone /> },
  { look: { skin: 2, head: 1, eyes: 1, nose: 0, mouth: 2, ears: 1, hair: 6, hairColor: 1, facialHair: 6 }, outfit: { shirt: "itchy-jumper", shorts: "chewed-jeans", accessory: "office-tie" }, holds: <Briefcase fill="#c99a62" clasp="#8a5a30" /> },
  // The jacket of one suit, the trousers of another.
  { look: { skin: 1, head: 4, eyes: 0, nose: 2, mouth: 0, ears: 0, hair: 6, hairColor: 3, facialHair: 4 }, costume: <Jacket fill="#b5813f" trousers="#6d7a4a" lapel="#d09a56" shirt="#ffe9a8" tie="#3f9a28" shoes="#8a5a30" />, holds: <Briefcase fill="#a5622f" clasp="#ffcf33" /> },
  { look: { skin: 5, head: 0, eyes: 0, nose: 5, mouth: 3, ears: 0, hair: 5, hairColor: 1, facialHair: 0 }, costume: <Jacket fill="#3f8f7a" trousers="#3a4152" lapel="#55a892" shirt="#fff" />, holds: <Folder fill="#e8a03a" paper /> },
  { look: { skin: 0, head: 2, eyes: 5, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 }, costume: <Jacket fill="#3a5fb0" lapel="#4f76cc" tie="#ffcf33" />, holds: <Briefcase fill="#3a2a22" clasp="#c4ccd8" /> },
  { look: { skin: 3, head: 0, eyes: 0, nose: 4, mouth: 0, ears: 0, hair: 1, hairColor: 1, facialHair: 0 }, costume: <Jacket fill="#4a4f5c" lapel="#626877" tie="#7a3f9a" />, holds: <><Combed /><Glasses /><Phone /></> },
  { look: { skin: 2, head: 3, eyes: 0, nose: 5, mouth: 3, ears: 0, hair: 9, hairColor: 0, facialHair: 0 }, costume: <><Jacket fill="#e4dccb" lapel="#f6f1e4" shirt="#23202e" shoes="#6b3a1e" /><Pearls /></>, holds: <Folder fill="#6b3a1e" /> },
  { look: { skin: 4, head: 2, eyes: 5, nose: 0, mouth: 0, ears: 2, hair: 1, hairColor: 4, facialHair: 3 }, costume: <Jacket fill="#1f2c52" lapel="#2b3b6c" tie="#8ea4c8" waistcoat="#2b3b6c" stripes="#3f5288" pocket="#fff" />, holds: <Phone /> },
  { look: { skin: 1, head: 0, eyes: 5, nose: 0, mouth: 0, ears: 0, hair: 1, hairColor: 5, facialHair: 0 }, costume: <Jacket fill="#16181f" lapel="#2a2d38" tie="#8c1c2e" pocket="#fff" double />, holds: <><Combed back /><Glasses frame="#d8b25a" /><Folder fill="#5a1420" /></> },
];

/** Pressed, or only looked at. */
function Standing({ upgrade, onPress, children }: { upgrade: Upgrade; onPress: StaffProps["onPress"]; children: ReactNode }) {
  return onPress ? <button type="button" data-upgrade={upgrade} onClick={onPress}>{children}</button> : <div data-upgrade={upgrade}>{children}</div>;
}

const Staff = ({ upgrade, people, level, label, onPress }: StaffProps & { upgrade: Upgrade; people: readonly Person[] }) => {
  const { look, outfit, costume, holds } = people[stageOf(level)]!;
  return <Standing upgrade={upgrade} onPress={onPress}><Character look={look} outfit={outfit} label={label} costume={costume}>{holds}</Character></Standing>;
};

export const Coach = (props: StaffProps) => <Staff upgrade="coach" people={COACHES} {...props} />;
export const Manager = (props: StaffProps) => <Staff upgrade="manager" people={MANAGERS} {...props} />;
