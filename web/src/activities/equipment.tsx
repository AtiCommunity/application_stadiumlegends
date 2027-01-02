/** What the trainings use once the player is somebody: bought by the town, then by a club, then by people who count everything. Each thing is drawn around 0,0, or stands on it. */
import { Group, INK, Shape } from "../character/ink.tsx";
import type { Tier } from "../tiers.ts";
import { times } from "./scenery.tsx";

/** From the town on. At first, trainings make do with what lies around. */
export type Better = Exclude<Tier, 0>;

/** The colours of what was bought: the main one, the one that shows, and the metal. */
const KIT = {
  1: { main: "#3f9a28", bright: "#ffcf33", metal: "#dfe5ee" },
  2: { main: "#2f5fa8", bright: "#fff", metal: "#c4ccd8" },
  3: { main: "#1a2547", bright: "#35d0ff", metal: "#eef2f8" },
} as const;

/** Real posts, and a net without a hole. From -96 to 138, 248 high. */
export const TallGoal = ({ tier }: { tier: Better }) => (
  <>
    <path d={times(9).map((cord) => `M${-88 + cord * 27} 4V248`).join("") + times(9).map((cord) => `M-90 ${14 + cord * 27}H134`).join("")} stroke="#fff" strokeWidth="2.5" opacity=".8" />
    <path d="M-96 250V0H138V250" fill="none" stroke={INK} strokeWidth="17" strokeLinejoin="round" />
    <path d="M-96 248V0H138V248" fill="none" stroke={tier === 3 ? "#eef2f8" : "#fff"} strokeWidth="10" strokeLinejoin="round" />
    {tier === 3 && <path d="M-96 240V0H138V240" fill="none" stroke="#35d0ff" strokeWidth="3" strokeLinejoin="round" />}
  </>
);

/** Hangs in the corner of the goal. The last one says how fast it was hit. */
export const Target = ({ tier }: { tier: Better }) => (
  <>
    <path d="M-24-44V-26M24-44V-26" stroke={INK} strokeWidth="5" />
    {tier === 1 && <><circle r="38" fill="#fff" stroke={INK} strokeWidth="5" /><circle r="25" fill="#e8413a" /><circle r="12" fill="#fff" /></>}
    {tier === 2 && <><Shape d="M-46-36H46V40H-46Z" fill="#2f5fa8" width={5} /><circle r="27" cy="2" fill="#fff" stroke={INK} strokeWidth="4" /><circle r="14" cy="2" fill="#ffcf33" stroke={INK} strokeWidth="3" /></>}
    {tier === 3 && (
      <>
        <Shape d="M-50-38H50V46H-50Z" fill="#0c1428" width={5} />
        <circle cy="-6" r="23" fill="none" stroke="#35d0ff" strokeWidth="7" /><circle cy="-6" r="8" fill="#ffcf33" />
        <path d="M-32 34H-10M-2 34H32" stroke="#8fe88a" strokeWidth="7" strokeLinecap="round" />
      </>
    )}
  </>
);

/** Somebody to pass to, or to get past: never tired, never late. */
export const Mannequin = ({ tier }: { tier: Better }) => {
  const { main, bright, metal } = KIT[tier];
  return (
    <>
      <Shape d="M-46 0Q-44-14 0-14Q44-14 46 0Z" fill={metal} width={4} />
      <Shape d="M-7-12V-74H7V-12Z" fill={metal} width={4} />
      <Shape d="M-44-62Q-58-150-46-190Q-40-212-18-216Q-32-232-30-254Q-26-284 0-284Q26-284 30-254Q32-232 18-216Q40-212 46-190Q58-150 44-62Z" fill={main} shade="M10-290H60V-58H18Z" width={5}>
        <path d="M-60-150H60V-126H-60Z" fill={bright} />
      </Shape>
      {tier === 3
        ? <><path d="M-16-256H16" stroke={bright} strokeWidth="9" strokeLinecap="round" /><circle cy="-94" r="9" fill={bright} /></>
        : <path d="M-13-184L0-196L13-184M0-196V-168" fill="none" stroke={bright} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
    </>
  );
};

/** Sends the ball back. Hit at -26,-283. */
export const Rebounder = ({ tier }: { tier: Better }) => {
  const { main, bright, metal } = KIT[tier];
  return (
    <>
      <path d="M-30-8L60-8L24-180" fill="none" stroke={INK} strokeWidth="14" strokeLinejoin="round" /><path d="M-30-8L60-8L24-180" fill="none" stroke={metal} strokeWidth="6" strokeLinejoin="round" />
      <Shape d="M-52-4L-10-330L34-326L-8 0Z" fill={main} shade="M6-334H40L-4 4H-30Z" width={5} />
      <path d="M-34-70L-24-150M-32-286L-14-318" stroke={bright} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="-16" cy="-240" rx="16" ry="34" transform="rotate(8 -16 -240)" fill="none" stroke={bright} strokeWidth="7" />
    </>
  );
};

/** What is tackled: leather, then foam, then foam with a number on it. */
export const TackleBag = ({ tier }: { tier: Better }) => {
  const { main, bright, metal } = KIT[tier];
  return (
    <>
      <Shape d="M-50 0Q-48-18 0-18Q48-18 50 0Z" fill={metal} width={4} />
      <Shape d="M-44-14Q-54-130-42-262Q0-286 42-262Q54-130 44-14Q0-2-44-14Z" fill={tier === 1 ? "#a5622f" : main} shade="M12-290H60V4H18Z" light="M-34-250H-24V-30H-34Z" lightOpacity={0.25} width={5}>
        {tier === 1 ? <path d="M-60-190H60M-60-100H60" stroke="#6e3f1c" strokeWidth="6" strokeDasharray="12 7" /> : <path d="M-60-214H60V-184H-60ZM-60-76H60V-54H-60Z" fill={bright} />}
      </Shape>
      {tier === 3 && <><Shape d="M-26-158H26V-112H-26Z" fill="#0c1428" width={4} /><path d="M-14-124V-146M0-124V-138M14-124V-150" stroke="#8fe88a" strokeWidth="7" /></>}
    </>
  );
};

/** To weave between. The last ones light up. */
export const Pole = ({ tier }: { tier: Better }) => {
  if (tier === 1) return <><Shape d="M-30 0L-26-10H26L30 0Z" fill="#ff8a3d" width={4} /><Shape d="M-22-10L-7-74Q0-80 7-74L22-10Z" fill="#ff8a3d" shade="M4-84H30V-6H9Z" width={4}><path d="M-22-46H22V-32H-24Z" fill="#fff" /></Shape></>;
  const { bright, metal } = KIT[tier];
  return (
    <>
      <Shape d="M-26 0Q-24-10 0-10Q24-10 26 0Z" fill={metal} width={4} />
      <Shape d="M-6-8V-176H6V-8Z" fill={tier === 2 ? "#ffcf33" : metal} width={4}>{tier === 2 && <path d="M-8-60H8V-90H-8ZM-8-120H8V-150H-8Z" fill="#e8413a" />}</Shape>
      <circle cy="-180" r="13" fill={tier === 2 ? "#2f5fa8" : bright} stroke={INK} strokeWidth="4" />
    </>
  );
};

/** Where the cleared balls end up, one after the other. 170 wide, and 110 high. */
export const Cage = ({ tier }: { tier: Better }) => {
  const { main, bright, metal } = KIT[tier];
  return (
    <>
      <path d={times(8).map((bar) => `M${-76 + bar * 22} 0V-106`).join("") + "M-80-36H80M-80-72H80"} stroke={metal} strokeWidth="4" />
      <path d="M-82 0V-108M82 0V-108M-82-4H82" stroke={INK} strokeWidth="11" strokeLinecap="round" />
      <Shape d="M-92-118H92V-100H-92Z" fill={main} width={4} />
      <Shape d="M-40-84H40V-34H-40Z" fill={tier === 3 ? "#0c1428" : "#fff"} width={4} />
      {tier === 3
        ? <path d="M-16-70V-46M0-70H16V-58H0V-46H16" fill="none" stroke={bright} strokeWidth="6" strokeLinejoin="round" />
        : <><path d="M-18-46L0-72L18-46Z" fill={tier === 1 ? "#3f9a28" : "#2f5fa8"} /></>}
    </>
  );
};

/** Runs beside the player, and always wins. Its clock is right. */
export const Pacer = ({ tier }: { tier: Better }) => {
  const { main, bright, metal } = KIT[tier];
  const wheels = [-34, 34].map((x) => <g key={x} transform={`translate(${x} -13)`}><g className="do-spin quick"><circle r="15" fill="#4a4356" stroke={INK} strokeWidth="5" /><path d="M-9 0H9M0-9V9" stroke={metal} strokeWidth="4" /></g></g>);
  return (
    <>
      <Shape d="M-60-18Q-62-46-34-48H30Q62-44 64-18Z" fill={tier === 1 ? "#e8413a" : main} shade="M-64-28H68V-14H-64Z" width={4} />
      {tier === 1
        ? <><path d="M-30-48V-104" stroke={INK} strokeWidth="5" /><Shape d="M-30-106L14-94L-30-78Z" fill={bright} width={4} /></>
        : <><Shape d="M-40-112H42V-46H-40Z" fill="#0c1428" width={5} /><path d="M-22-92V-66M-6-92H8V-79H-6V-66H8M22-92H32V-66H22" fill="none" stroke={tier === 3 ? bright : "#ffcf33"} strokeWidth="6" strokeLinejoin="round" /></>}
      {tier === 3 && <path d="M-52-34H54" stroke={bright} strokeWidth="6" strokeLinecap="round" />}
      {wheels}
    </>
  );
};

/** To be raced. The mower of the groundsman, then carts that time it all. */
export const Cart = ({ tier }: { tier: Better }) => {
  const { main, bright, metal } = KIT[tier];
  return (
    <>
      <Shape d={tier === 1 ? "M-104-26V-76H-10L4-54H44V-96H104V-26Z" : "M-106-26Q-110-74-80-78H10L34-60Q98-60 106-26Z"} fill={tier === 1 ? "#e8413a" : main} shade="M-114-46H114V-20H-114Z" width={5} />
      {tier === 1
        ? <><Shape d="M8-60L-4-112H10L26-60Z" fill="#4a4356" width={4} /><path d="M56-96V-126" stroke={INK} strokeWidth="9" strokeLinecap="round" /></>
        : <><path d="M-84-76V-188M20-70V-188" stroke={INK} strokeWidth="9" /><Shape d="M-104-204H40V-184H-104Z" fill={metal} width={4} /><Shape d="M-76-160H10V-96H-76Z" fill="#0c1428" width={5} /><path d="M-60-140V-114M-46-140H-34V-127H-46V-114H-34M-14-140H-4V-114H-14Z" fill="none" stroke={tier === 3 ? bright : "#ffcf33"} strokeWidth="6" strokeLinejoin="round" /></>}
      {tier === 3 && <path d="M-98-46H98" stroke={bright} strokeWidth="6" strokeLinecap="round" />}
      {[-64, 66].map((x) => <g key={x} transform={`translate(${x} -20)`}><g className="do-spin quick"><circle r="24" fill="#4a4356" stroke={INK} strokeWidth="6" /><path d="M-14 0H14M0-14V14" stroke={metal} strokeWidth="5" /></g></g>)}
    </>
  );
};

/** What comes flying at the gymnasium, once the vegetables are over. */
export const Missile = ({ tier, third = false }: { tier: Better; third?: boolean }) => {
  if (tier === 1 && !third) return <><Shape d="M-46 0Q-44-16 0-18Q44-16 46 0Q44 12 0 14Q-44 12-46 0Z" fill="#3f8bff" light="M-34-4Q-20-12 10-12V-6Q-20-6-34-4Z" width={4} /></>;
  if (third) return <Shape d="M-34-24Q-14-32 0-24Q20-32 34-22Q40 0 32 22Q12 32 0 24Q-20 32-34 20Q-40 0-34-24Z" fill="#ffcf33" shade="M8-34H44V34H2Z" width={4}><path d="M-16-8h.1M4 6h.1M-10 12h.1M14-10h.1" stroke="#c98a1a" strokeWidth="9" strokeLinecap="round" /></Shape>;
  return <><circle r="25" fill="#d8f24a" stroke={INK} strokeWidth="4" /><path d="M-18-16Q0 0-18 16M18-16Q0 0 18 16" fill="none" stroke="#fff" strokeWidth="5" />{tier === 3 && <circle r="34" fill="none" stroke="#35d0ff" strokeWidth="5" />}</>;
};

/** A mark of water, left by a sponge. */
export const Splash = () => (
  <Shape d="M-60-4Q-84-40-46-44Q-40-86-6-60Q30-92 46-50Q92-44 66-2Q90 40 46 40Q30 80 0 54Q-36 78-46 38Q-84 30-60-4Z" fill="#8ecbff" light="M-44-26Q-30-46-8-44L-14-30Q-30-32-36-16Z" lightOpacity={0.8} width={5} />
);

export const Spray = ({ tier }: { tier: Better }) => (
  <Shape d="M-60 6Q-66-20-44-24Q-50-54-26-44Q-16-80 2-48Q24-72 28-38Q56-42 44-16Q64-12 58 6Z" fill={tier === 1 ? "#6fae3c" : "#8ecbff"} shade="M-60-6H60V8H-60Z" width={4} />
);

/** What a ball hangs from, above 0,0. */
export const Hanger = ({ tier }: { tier: Better }) => {
  const { metal, bright } = KIT[tier];
  return <><path d="M0 0V300" stroke={INK} strokeWidth="14" /><path d="M0 0V300" stroke={metal} strokeWidth="7" />{tier > 1 && <Group y={292}><Shape d="M-15-16H15V10H-15Z" fill={tier === 2 ? "#2f5fa8" : bright} width={4} /></Group>}</>;
};
