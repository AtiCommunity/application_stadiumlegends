/** The coach and the manager. Always the same faces: what they wear and hold tells how far their part of the club has come. */
import type { ReactNode } from "react";
import type { Upgrade } from "../../../server/src/game/club.ts";
import type { Outfit } from "../../../server/src/game/gear.ts";
import type { Look } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Group, INK, Ink, Shape } from "../character/ink.tsx";
import { sinceLook, stageOf, towardsNext } from "./stage.ts";

const COACH: Look = { skin: 4, head: 2, eyes: 3, nose: 2, mouth: 0, ears: 2, hair: 0, hairColor: 0, facialHair: 1 };
const MANAGER: Look = { skin: 1, head: 3, eyes: 1, nose: 5, mouth: 5, ears: 1, hair: 7, hairColor: 5, facialHair: 0 };

interface StaffProps {
  level: number;
  label: string;
  /** Absent: there is nothing to open. */
  onPress?: (() => void) | undefined;
}

/** Of one look: gear from the shop, then clothes and objects of their own. */
interface Appearance {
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

const Jacket = ({ fill, trousers, lapel, tie }: { fill: string; trousers?: string; lapel: string; tie: string }) => (
  <>
    <Suit fill={fill} trousers={trousers}>
      <path d="M-28 -14H28L0 100Z" fill="#fff" stroke={INK} strokeWidth="5" />
      <path d="M-8 8H8L5 20L12 74L0 92L-12 74L-5 20Z" fill={tie} stroke={INK} strokeWidth="4" />
      <path d="M-28 -14L-46 30L-32 38L-36 50L0 104L36 50L32 38L46 30L28 -14L0 100Z" fill={lapel} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M0 102V172" stroke={INK} strokeWidth="5" />
      <circle cx="10" cy="120" r="5" fill={INK} /><circle cx="10" cy="142" r="5" fill={INK} />
    </Suit>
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

const Headset = () => (
  <>
    <path d="M70 196C60 20 260 20 250 196" fill="none" stroke={INK} strokeWidth="15" />
    <path d="M70 196C60 20 260 20 250 196" fill="none" stroke="#dfe5ee" strokeWidth="6" />
    <Shape d="M54 176H82V230H54Z" fill="#3a4152" light="M58 180H64V226H58Z" />
    <Shape d="M238 176H266V230H238Z" fill="#3a4152" />
    <path d="M68 230Q74 284 112 282" fill="none" stroke={INK} strokeWidth="7" />
    <Shape d="M106 272H130V292H106Z" fill="#e8413a" width={4} />
  </>
);

const Crown = () => (
  <Group x={160} y={84}>
    <Shape d="M-66 18L-80 -52L-42 -24L0 -76L42 -24L80 -52L66 18Q0 2 -66 18Z" fill="#ffcf33" shade="M30 -80H90V24H40Z" light="M-60 -20L-52 8H-44L-50 -18Z" />
    {[[-80, -54], [0, -78], [80, -54]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill="#e8413a" stroke={INK} strokeWidth="4" />)}
    <Shape d="M-12 -14L0 -28L12 -14L0 0Z" fill="#3f8bff" width={4} />
  </Group>
);

const TopHat = () => (
  <Group x={164} y={86} rotate={6}>
    <Shape d="M-52 8L-60 -84Q0 -102 60 -84L52 8Z" fill="#4b2a7b" shade="M22 -110H70V16H28Z" light="M-46 -70H-36L-34 -10H-42Z">
      <path d="M-60 -24Q0 -12 60 -24V2Q0 14 -60 2Z" fill="#ffcf33" stroke={INK} strokeWidth="4" />
    </Shape>
    <Shape d="M-92 4Q0 -20 92 4Q96 20 80 20Q0 0 -80 20Q-96 20 -92 4Z" fill="#4b2a7b" light="M-78 6Q-40 -6 0 -8V-4Q-40 -2 -76 12Z" />
  </Group>
);

const DarkGlasses = () => (
  <>
    <path d="M84 178H236" stroke={INK} strokeWidth="9" />
    <Shape d="M92 172H152V190Q148 216 122 216Q96 216 92 190Z" fill="#23202e" light="M102 176L120 176L104 200Z" />
    <Shape d="M168 172H228V190Q224 216 198 216Q172 216 168 190Z" fill="#23202e" light="M178 176L196 176L180 200Z" />
  </>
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

const Megaphone = () => (
  <Group x={88} y={420} rotate={-24}>
    <Shape d="M-8 0H10L6 30H-6Z" fill="#3a4152" width={4} />
    <Shape d="M26 -16V12L-34 32V-36Z" fill="#ffcf33" shade="M-40 6H30V40H-40Z" />
    <Shape d="M-40 -40H-30V36H-40Z" fill="#fff" width={4} />
  </Group>
);

const Ladle = () => (
  <Group x={96} y={424} rotate={-16}>
    <Shape d="M-5 -66H5V26H-5Z" fill="#c9803f" width={4} />
    <Shape d="M-20 -72H20Q18 -44 0 -44Q-18 -44 -20 -72Z" fill="#a5622f" width={4} />
  </Group>
);

const Phone = ({ fill }: { fill: string }) => (
  <Group x={222} y={414} rotate={14}>
    <Shape d="M-15 -34H15V26H-15Z" fill={fill} />
    <path d="M-9 -26H9V12H-9Z" fill="#8ecbff" stroke={INK} strokeWidth="3" />
    <circle cy="19" r="3" fill={INK} />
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

const Briefcase = () => (
  <Group x={224} y={446}>
    <path d="M-12 -16V-28H12V-16" fill="none" stroke={INK} strokeWidth="7" />
    <Shape d="M-36 -18H36V32H-36Z" fill="#a5622f" shade="M-40 10H40V36H-40Z"><path d="M-40 2H40" stroke={INK} strokeWidth="4" /></Shape>
    <Shape d="M-7 -4H7V10H-7Z" fill="#ffcf33" width={4} />
  </Group>
);

const Cane = () => (
  <>
    <Shape d="M218 404H228V502H218Z" fill="#23202e" width={4} />
    <circle cx="223" cy="398" r="14" fill="#ffcf33" stroke={INK} strokeWidth="5" />
  </>
);

const Chain = () => (
  <>
    <path d="M-34 6Q-20 74 0 82Q20 74 34 6" fill="none" stroke={INK} strokeWidth="14" />
    <path d="M-34 6Q-20 74 0 82Q20 74 34 6" fill="none" stroke="#ffcf33" strokeWidth="7" strokeDasharray="8 3" />
    <circle cy="92" r="17" fill="#ffcf33" stroke={INK} strokeWidth="5" />
    <path d="M0 82L3 89L11 90L5 95L7 103L0 99L-7 103L-5 95L-11 90L-3 89Z" fill="#e8413a" />
  </>
);

const Fur = () => (
  <Shape
    d="M-64 24Q-74 4 -52 2Q-44 -18 -26 -10Q0 12 26 -10Q44 -18 52 2Q74 4 64 24Q72 44 50 44Q44 62 28 50Q14 66 0 52Q-14 66 -28 50Q-44 62 -50 44Q-72 44 -64 24Z"
    fill="#fff"
    shade="M24 -20H80V70H30Z"
  >
    {[[-44, 20], [-20, 34], [8, 30], [34, 26], [50, 14]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="5" ry="8" fill={INK} />)}
  </Shape>
);

/** One per look, from level 0 to the last one. */
const COACHES: readonly Appearance[] = [
  { outfit: { head: "colander", shirt: "bin-bag", shorts: "curtain-shorts", boots: "rabbit-slippers" }, holds: <Ladle /> },
  { outfit: { head: "traffic-cone", shirt: "pyjama-top", shorts: "cardboard-shorts", boots: "flippers" }, holds: <Ladle /> },
  { outfit: { head: "bobble-hat", shirt: "pyjama-top", shorts: "chewed-jeans", boots: "rain-boots" }, costume: <Whistle fill="#c9803f" /> },
  { outfit: { head: "propeller-cap", shirt: "holiday-shirt", shorts: "chewed-jeans", socks: "odd-socks" }, costume: <Whistle fill="#c9803f" />, holds: <Clipboard /> },
  { outfit: { shirt: "itchy-jumper", shorts: "chewed-jeans" }, costume: <Whistle fill="#c4ccd8" />, holds: <><Cap fill="#3f9a28" peak="#2c7a1c" /><Clipboard /></> },
  { costume: <><Tracksuit fill="#8a93a3" stripe="#8be04a" /><Whistle fill="#c4ccd8" /></>, holds: <><Cap fill="#8be04a" peak="#4c9a24" /><Clipboard /></> },
  { costume: <><Tracksuit fill="#2f6fe0" stripe="#ffffff" /><Whistle fill="#c4ccd8" /></>, holds: <><Cap fill="#2f6fe0" peak="#1747b0" /><Clipboard /></> },
  { costume: <><Tracksuit fill="#d8322c" stripe="#ffcf33" /><Whistle fill="#ffcf33" /></>, holds: <><Headset /><Clipboard /></> },
  { costume: <Jacket fill="#2b2f3b" lapel="#454b5c" tie="#e8413a" />, holds: <><Headset /><Megaphone /></> },
  { costume: <><Tracksuit fill="#eef2f8" stripe="#3fb6e8" /><Whistle fill="#ffcf33" /></>, holds: <><Headset /><DarkGlasses /><Megaphone /></> },
  { costume: <><Tracksuit fill="#ffc21f" stripe="#8a2be0" /><Whistle fill="#ffffff" /></>, holds: <><Crown /><DarkGlasses /><Megaphone /></> },
];

const MANAGERS: readonly Appearance[] = [
  { outfit: { shirt: "printed-tuxedo", shorts: "heart-boxers", socks: "holey-socks", boots: "rabbit-slippers" }, holds: <TinPhone /> },
  { outfit: { head: "paper-hat", shirt: "printed-tuxedo", shorts: "cardboard-shorts", socks: "odd-socks", boots: "wooden-clogs" }, holds: <TinPhone /> },
  { outfit: { shirt: "printed-tuxedo", shorts: "chewed-jeans", boots: "wooden-clogs", accessory: "office-tie" }, holds: <Phone fill="#8a8f9c" /> },
  { outfit: { shirt: "holiday-shirt", shorts: "chewed-jeans", accessory: "office-tie" }, holds: <Briefcase /> },
  { costume: <Jacket fill="#a9743c" trousers="#6d7a4a" lapel="#c48d50" tie="#3f9a28" />, holds: <Briefcase /> },
  { costume: <Jacket fill="#3f7d5a" trousers="#54606e" lapel="#56996f" tie="#ffcf33" />, holds: <Briefcase /> },
  { costume: <Jacket fill="#2c3f78" lapel="#3d55a0" tie="#e8413a" />, holds: <Briefcase /> },
  { costume: <Jacket fill="#3a3f4c" lapel="#596072" tie="#b06be0" />, holds: <><DarkGlasses /><Phone fill="#c4ccd8" /></> },
  { costume: <><Jacket fill="#f4f1e6" lapel="#ffffff" tie="#23202e" /><Chain /></>, holds: <><DarkGlasses /><Phone fill="#ffcf33" /></> },
  { costume: <><Jacket fill="#c81e5a" lapel="#23202e" tie="#ffcf33" /><Chain /></>, holds: <><TopHat /><Phone fill="#ffcf33" /></> },
  { costume: <><Jacket fill="#7a3fc4" lapel="#ffcf33" tie="#e8413a" /><Fur /><Chain /></>, holds: <><TopHat /><DarkGlasses /><Cane /></> },
];

/** Full at the last level. */
const pileOf = (level: number) => (towardsNext(level) === 1 ? 10 : sinceLook(level));

const CONES = ["#b98a5a", "#c9803f", "#d98a4a", "#ffb27a", "#ff9a5c", "#ff7a1f", "#ff5a1f", "#e8413a", "#b06be0", "#3fb6e8", "#ffcf33"];

/** One more cone per level, on the right of the coach. A new look starts a new pile, of better cones. */
const Cones = ({ level }: { level: number }) => (
  <Group x={278} y={500}>
    {Array.from({ length: pileOf(level) }, (_, index) => (
      <g key={index} transform={`translate(${((index * 5) % 7) - 3} ${-index * 11})`}>
        <Shape d="M-30 0V-8H-20L-6 -46H6L20 -8H30V0Z" fill={CONES[stageOf(level)]!} shade="M6 -50H40V4H12Z" width={4}>
          <path d="M-20 -26H20V-16H-20Z" fill="#fff" />
        </Shape>
      </g>
    ))}
  </Group>
);

/** One more newspaper per level, on the left of the manager, until the next look. */
const Newspapers = ({ level }: { level: number }) => (
  <Group x={42} y={500}>
    {Array.from({ length: pileOf(level) }, (_, index) => (
      <g key={index} transform={`translate(${((index * 5) % 9) - 4} ${-index * 11})`}>
        <Shape d="M-36 0V-11H36V0Z" fill={index % 3 ? "#f6f4ea" : "#ffd9c2"} shade="M14 -12H40V2H14Z" width={4} />
        <Ink strokes={[[-28, -5, -10, -7, 10, -5]]} width={2} />
      </g>
    ))}
  </Group>
);

/** Pressed, or only looked at. */
function Standing({ upgrade, onPress, children }: { upgrade: Upgrade; onPress: StaffProps["onPress"]; children: ReactNode }) {
  return onPress ? <button type="button" data-upgrade={upgrade} onClick={onPress}>{children}</button> : <div data-upgrade={upgrade}>{children}</div>;
}

export function Coach({ level, label, onPress }: StaffProps) {
  const { outfit, costume, holds } = COACHES[stageOf(level)]!;
  return (
    <Standing upgrade="coach" onPress={onPress}>
      <Character look={COACH} outfit={outfit} label={label} costume={costume}>{holds}<Cones level={level} /></Character>
    </Standing>
  );
}

export function Manager({ level, label, onPress }: StaffProps) {
  const { outfit, costume, holds } = MANAGERS[stageOf(level)]!;
  return (
    <Standing upgrade="manager" onPress={onPress}>
      <Character look={MANAGER} outfit={outfit} label={label} costume={costume}>{holds}<Newspapers level={level} /></Character>
    </Standing>
  );
}
