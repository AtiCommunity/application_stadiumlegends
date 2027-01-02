/** What the snack bar sells, each on its own. Decorative: its name is written next to it. */
import { memo, type ReactNode } from "react";
import { modelOf } from "../../../server/src/game/gear.ts";
import { foodFinishOf } from "./finish.ts";
import { Finished } from "./Finished.tsx";
import { Group, Ink, INK, Shape } from "./ink.tsx";

/** What is in it rises above the rim. */
function Bowl({ fill, soup, children }: { fill: string; soup: string; children?: ReactNode }) {
  return (
    <>
      <Shape d="M12 50C12 34 108 34 108 50C108 64 12 64 12 50Z" fill={soup} width={4} />
      {children}
      <Shape d="M12 50C14 82 36 94 60 94S106 82 108 50C96 66 24 66 12 50Z" fill={fill} shade="M78 50H112V98H62Q84 84 78 50Z" light="M20 64Q26 78 36 84L32 88Q20 78 16 64Z" width={4} />
    </>
  );
}

/** `level`: how high it is filled. */
function Glass({ liquid, level = 30, children }: { liquid: string; level?: number; children?: ReactNode }) {
  return (
    <Shape d="M32 14L41 94H79L88 14Z" fill="#dff1fa" light="M40 20H48L54 88H47Z" lightOpacity={0.6} width={4}>
      <path d={`M20 ${level}H100V100H20Z`} fill={liquid} />
      <path d={`M20 ${level}H100`} stroke={INK} strokeWidth="3" />
      {children}
    </Shape>
  );
}

const Steam = ({ x = 0 }: { x?: number }) => <Ink strokes={[[44 + x, 30, 34 + x, 20, 44 + x, 6], [60 + x, 28, 70 + x, 16, 60 + x, 4], [76 + x, 30, 66 + x, 20, 76 + x, 6]]} width={3} color="#fff" />;
const STAR = "M0-10L3-3L10-3L4 2L6 10L0 5L-6 10L-4 2L-10-3L-3-3Z";
const DROP = "M0-9Q8 2 6 6Q0 13-6 6Q-8 2 0-9Z";
const BOLT = "M6-22L-14 4H-2L-8 24L14-4H2Z";

const DRAWINGS: Readonly<Record<string, ReactNode>> = {
  "cold-chips": (
    <>
      {[[34, 18, -10], [44, 10, -4], [54, 16, 3], [64, 8, -2], [74, 14, 6], [82, 20, 12]].map(([x, y, turn]) => (
        <Group key={x} x={x!} y={y!} rotate={turn!}><Shape d="M-5 0H5V52H-5Z" fill="#ffd54a" width={3} /></Group>
      ))}
      <Shape d="M26 44Q60 58 94 44L86 94H34Z" fill="#e8413a" shade="M74 40H98V98H66Z" width={4}><path d="M48 40L50 98H60L60 40ZM72 40L68 98H78L84 40Z" fill="#fff" /></Shape>
      <Shape d="M26 44Q60 58 94 44L92 54L88 50L84 66L78 52L70 62L64 54L56 72L50 54L42 60L38 51L32 62Z" fill="#bfe9ff" width={3} />
    </>
  ),
  "volcano-curry": (
    <Bowl fill="#3b6fb5" soup="#e88a1a">
      <Shape d="M26 54L48 20Q60 26 72 20L94 54Q60 64 26 54Z" fill="#8a4a1f" shade="M70 16L100 60H64Z" width={4} />
      <Shape d="M48 20Q60 12 72 20L80 34Q76 44 72 34Q68 30 66 42Q62 52 58 40Q54 30 50 36Q44 42 42 32Z" fill="#ff5a1f" width={3} />
      <Ink strokes={[[52, 12, 44, 8, 42, 2], [60, 10, 62, 4, 60, 0], [68, 12, 76, 8, 78, 2]]} width={4} color="#ff5a1f" />
    </Bowl>
  ),
  "shared-crisps": (
    <>
      <Shape d="M34 8L42 12L50 8L60 12L70 8L78 12L86 8L82 24Q96 56 88 94L78 90L70 94L60 90L50 94L42 90L32 94Q24 56 38 24Z" fill="#8a4fd0" shade="M78 4H100V98H70Q84 50 78 4Z" light="M40 28Q34 54 38 80L44 78Q42 54 46 28Z" width={4}>
        <path d="M20 40H100V68H20Z" fill="#ffcf33" />
      </Shape>
      <Shape d="M42 54Q48 40 62 44Q78 46 78 56Q70 68 56 64Q46 64 42 54Z" fill="#f0a63a" width={3} />
      <Ink strokes={[[52, 52, 58, 48, 66, 52], [56, 59, 62, 56, 70, 58]]} width={2} />
    </>
  ),
  "alphabet-soup": (
    <Bowl fill="#3f9a28" soup="#ffb03a">
      <path d="M28 54L36 38L44 54M31 48H41M54 40V56M54 40Q66 40 62 47Q56 48 54 48Q68 48 64 55Q60 57 54 56M88 42Q74 38 74 48Q74 58 88 54" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 54L36 38L44 54M31 48H41M54 40V56M54 40Q66 40 62 47Q56 48 54 48Q68 48 64 55Q60 57 54 56M88 42Q74 38 74 48Q74 58 88 54" fill="none" stroke="#fff3c4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </Bowl>
  ),
  "stale-bread": (
    <>
      <Shape d="M8 66C4 40 26 26 60 26S116 40 112 66Q112 84 94 84H26Q8 84 8 66Z" fill="#c98a45" shade="M2 70Q60 82 118 64V90H2Z" light="M22 46Q34 34 56 33L54 38Q36 40 26 50Z" width={4} />
      <Ink strokes={[[36, 36, 34, 46, 42, 54], [56, 32, 54, 44, 62, 52], [76, 34, 74, 46, 82, 52]]} width={5} color="#7c4a1c" />
      <Ink strokes={[[92, 42, 84, 50, 92, 58], [92, 58, 98, 64, 90, 74], [92, 58, 86, 62, 80, 62]]} width={3} />
      <Group x={38} y={66} rotate={-16}>
        <Shape d="M-16-6H16V6H-16Z" fill="#f3c9a0" width={3} /><path d="M-5-6H5V6H-5Z" fill="#fff" opacity=".7" />
      </Group>
    </>
  ),
  "concrete-lasagne": (
    <>
      <Shape d="M4 82C4 70 116 70 116 82S4 96 4 82Z" fill="#fff" shade="M4 86H116V98H4Z" width={4} />
      {[[62, "#9aa0a6"], [52, "#d8402f"], [42, "#9aa0a6"], [32, "#d8402f"]].map(([y, fill]) => (
        <Shape key={y} d={`M20 ${y}H100V${Number(y) + 14}H20Z`} fill={String(fill)} width={3} />
      ))}
      <Shape d="M18 22H102V36L94 46L86 36L72 36L64 44L56 36H18Z" fill="#b4babf" shade="M78 16H110V50H70Z" width={4} />
      <Ink strokes={[[36, 64, 42, 70, 38, 76], [70, 26, 76, 30, 72, 35]]} width={3} />
      {[28, 44, 58].map((x) => <circle key={x} cx={x} cy={28 + (x % 3)} r="2" fill={INK} />)}
    </>
  ),
  "popping-candy": (
    <>
      <Shape d="M60 2L70 22L92 8L88 32L114 34L94 52L112 72L86 70L84 94L64 78L44 96L40 72L10 76L28 54L6 36L32 34L28 10L50 22Z" fill="#ff5a1f" width={4} />
      <Shape d="M60 24L68 38L84 34L78 50L90 60L74 62L66 76L58 64L40 68L46 54L32 42L50 42Z" fill="#ffcf33" width={3} />
      {[[40, 34, "#ff6fb0", -24], [78, 62, "#5fb0ff", 18], [58, 52, "#9be23c", 4]].map(([x, y, fill, turn]) => (
        <Group key={String(fill)} x={Number(x)} y={Number(y)} rotate={Number(turn)}>
          <Shape d="M-9 0L-20-8V8ZM9 0L20-8V8Z" fill={String(fill)} width={3} />
          <Shape d="M-10 0A10 10 0 0 1 10 0A10 10 0 0 1-10 0Z" fill={String(fill)} light="M-6-4Q-2-8 4-7L2-3Q-2-4-5-1Z" lightOpacity={0.7} width={3} />
        </Group>
      ))}
    </>
  ),
  "jumping-beans": (
    <>
      {[[30, 46, "#b5452a", -18], [62, 28, "#3f9a28", 10], [92, 52, "#8a4fd0", 20]].map(([x, y, fill, turn]) => (
        <Group key={String(fill)} x={Number(x)} y={Number(y)} rotate={Number(turn)}>
          <Ink strokes={[[-5, 16, -10, 24, -4, 30], [5, 16, 10, 24, 12, 30]]} width={4} />
          <Shape d="M-14-4C-16-26 14-28 15-6C16 6 10 8 12 16C10 26-10 24-13 12C-14 6-13 2-14-4Z" fill={String(fill)} light="M-9-6Q-9-16 0-17L0-12Q-5-11-5-4Z" width={4} />
          <circle cx="-3" cy="-5" r="4" fill="#fff" /><circle cx="7" cy="-5" r="4" fill="#fff" />
          <circle cx="-2" cy="-5" r="2" fill={INK} /><circle cx="8" cy="-5" r="2" fill={INK} />
          <Ink strokes={[[-4, 4, 3, 10, 9, 4]]} width={3} />
        </Group>
      ))}
      <Ink strokes={[[18, 92, 30, 86, 42, 92], [50, 78, 62, 72, 74, 78], [82, 96, 94, 90, 106, 96]]} width={4} color="#fff" />
    </>
  ),
  "bottomless-pasta": (
    <Bowl fill="#e8413a" soup="#f6d873">
      <Shape d="M18 52Q18 14 60 12Q102 14 102 52Q60 66 18 52Z" fill="#f6d873" shade="M76 10Q108 20 106 60H72Q92 36 76 10Z" width={4}>
        <path d="M22 44Q40 18 58 44T98 40M30 30Q50 50 66 28T96 30M24 56Q44 34 60 56T100 54M40 18Q56 34 74 16" fill="none" stroke="#b98a24" strokeWidth="3" />
      </Shape>
      <Shape d="M44 22Q46 8 60 8Q76 8 78 22Q70 30 62 24Q52 32 44 22Z" fill="#d8402f" width={3} />
    </Bowl>
  ),
  "grandmother-stew": (
    <>
      <Steam />
      <Shape d="M4 48H18V60H4ZM102 48H116V60H102Z" fill="#4b5560" width={4} />
      <Shape d="M16 38H104V80Q104 94 90 94H30Q16 94 16 80Z" fill="#3b6fb5" shade="M80 34H108V98H70Q84 70 80 34Z" light="M24 46H30V78H24Z" width={4} />
      <Shape d="M12 32H108V44H12Z" fill="#5f93d6" width={4} />
      <Shape d="M60 84C38 70 44 54 54 54Q58 54 60 59Q62 54 66 54C76 54 82 70 60 84Z" fill="#ff6f8f" width={3} />
    </>
  ),
  "shaken-soda": (
    <>
      <Shape d="M58 34C40 30 34 20 38 10Q46 14 48 4Q56 10 62 0Q68 10 78 4Q78 14 88 12Q88 28 70 34Z" fill="#e6f7ff" width={4} />
      <Group x={22} y={24}><Shape d={DROP} fill="#e6f7ff" width={3} /></Group>
      <Group x={102} y={26} rotate={20}><Shape d={DROP} fill="#e6f7ff" width={3} /></Group>
      <Shape d="M40 34H84L90 42V86L84 94H40L34 86V42Z" fill="#e8413a" shade="M76 30H96V98H70Z" light="M41 46H47V84H41Z" width={4}>
        <path d="M30 74Q50 50 62 64T96 52V68Q78 64 64 76T30 88Z" fill="#fff" />
        <path d="M30 30H96V42H30Z" fill="#dfe5ee" />
      </Shape>
      <Ink strokes={[[18, 48, 10, 60, 18, 74], [104, 48, 112, 60, 104, 74]]} width={4} color="#fff" />
    </>
  ),
  "gossip-tea": (
    <>
      <Shape d="M52 4H108Q116 4 116 12V28Q116 36 108 36H84L70 48L72 36H52Q44 36 44 28V12Q44 4 52 4Z" fill="#fff" width={4} />
      {[62, 80, 98].map((x) => <circle key={x} cx={x} cy="20" r="4.5" fill={INK} />)}
      <Shape d="M76 58Q102 54 98 70Q94 82 74 78L75 71Q88 73 90 67Q90 63 76 65Z" fill="#ff9ec4" width={3} />
      <Shape d="M10 50H80Q80 88 58 90H32Q10 88 10 50Z" fill="#ff9ec4" shade="M60 46H84V94H52Q66 78 60 46Z" light="M18 56H24Q24 74 32 82L26 82Q18 74 18 56Z" width={4} />
      <Shape d="M4 90H88Q84 98 74 98H18Q8 98 4 90Z" fill="#fff" width={3} />
      <Ink strokes={[[30, 50, 26, 60, 30, 68]]} width={2} /><Shape d="M24 66H37V78H24Z" fill="#ffcf33" width={3} />
    </>
  ),
  "cactus-juice": (
    <>
      <Glass liquid="#5cc13a" level={26}>
        <path d="M52 40V52M70 48V60M56 64V76M68 74V86" stroke={INK} strokeWidth="3" />
      </Glass>
      <Ink strokes={[[32, 30, 24, 28, 18, 30], [36, 52, 28, 52, 22, 55], [39, 74, 32, 76, 26, 80], [88, 30, 96, 28, 102, 30], [84, 52, 92, 52, 98, 55], [81, 74, 88, 76, 94, 80]]} width={4} />
      <Group x={78} y={16}>
        {[0, 72, 144, 216, 288].map((turn) => <Group key={turn} rotate={turn}><Shape d="M0 0Q-9-9 0-16Q9-9 0 0Z" fill="#ff6fb0" width={3} /></Group>)}
        <circle r="4.5" fill="#ffcf33" />
      </Group>
    </>
  ),
  "triple-coffee": (
    <>
      <Ink strokes={[[52, 12, 44, 6, 52, 0], [68, 12, 76, 6, 68, 0]]} width={3} color="#fff" />
      {[68, 41, 14].map((y, index) => (
        <Group key={y} x={index % 2 ? 4 : -2} y={y}>
          <Shape d="M82 4Q102 2 98 14Q94 24 80 20L81 14Q90 16 91 11Q91 8 82 10Z" fill="#fff" width={3} />
          <Shape d="M32 0H86Q86 28 72 28H46Q32 28 32 0Z" fill={["#5fb0ff", "#ffcf33", "#e8413a"][index]!} shade="M68-2H90V32H62Q74 16 68-2Z" width={4} />
          <Shape d="M30-3H88V5H30Z" fill="#5a3216" width={3} />
        </Group>
      ))}
    </>
  ),
  "hose-water": (
    <>
      <path d="M8 88C50 98 64 78 40 66S10 34 50 32" fill="none" stroke={INK} strokeWidth="18" strokeLinecap="round" />
      <path d="M8 88C50 98 64 78 40 66S10 34 50 32" fill="none" stroke="#3f9a28" strokeWidth="10" strokeLinecap="round" />
      <Shape d="M46 20H62L78 14V50L62 44H46Z" fill="#ffcf33" shade="M44 36H80V54H44Z" width={4} />
      <Shape d="M80 24Q104 24 112 50Q104 46 102 58Q94 40 80 40Z" fill="#7fd0ff" light="M84 28Q96 30 102 40L96 36Q90 32 84 32Z" width={4} />
      {[[86, 62], [102, 76], [84, 86]].map(([x, y]) => <Group key={y} x={x!} y={y!}><Shape d={DROP} fill="#7fd0ff" width={3} /></Group>)}
    </>
  ),
  "boss-lemonade": (
    <>
      <Glass liquid="#ffe14a" level={28} />
      <Shape d="M34 38L58 46V50L36 58ZM86 38L62 46V50L84 58Z" fill="#fff" width={3} />
      <Shape d="M53 44H67L64 54L72 84L60 92L48 84L56 54Z" fill="#c42a2a" shade="M60 40H76V94H60Z" width={3} />
      <Group x={88} y={16}>
        <Shape d="M-15 0A15 15 0 0 1 15 0A15 15 0 0 1-15 0Z" fill="#ffcf33" width={4} />
        <circle r="10" fill="#fff6b0" /><path d="M-10 0H10M-5-9L5 9M5-9L-5 9" stroke="#ffcf33" strokeWidth="2.5" />
      </Group>
    </>
  ),
  "golden-smoothie": (
    <>
      <Ink strokes={[[66, 30, 70, 14, 84, 4]]} width={7} color="#e8413a" />
      <Shape d="M30 32Q32 12 60 12T90 32Z" fill="#fff3c4" light="M40 28Q42 18 54 17L53 21Q46 22 45 28Z" lightOpacity={0.9} width={4} />
      <Shape d="M32 36L40 94H80L88 36Z" fill="#ffb800" shade="M74 34H92V98H66Z" light="M41 42H48L53 88H47Z" lightOpacity={0.7} width={4} />
      <Shape d="M26 30H94V40H26Z" fill="#ffe14a" width={4} />
      <Group x={60} y={66} scale={1.3}><Shape d={STAR} fill="#fff" width={3} /></Group>
      {[[16, 20], [104, 54], [18, 72]].map(([x, y]) => <Group key={y} x={x!} y={y!} scale={0.9}><Shape d={STAR} fill="#ffe14a" width={3} /></Group>)}
    </>
  ),
  "turbo-syrup": (
    <>
      <Shape d="M36 92Q8 92 4 72Q16 78 14 62Q4 56 12 42Q20 54 30 46Q28 36 38 32Z" fill="#ff5a1f" width={4} />
      <Shape d="M38 86Q20 84 18 74Q28 76 28 62Q34 66 40 56Z" fill="#ffcf33" width={3} />
      <Shape d="M54 20H76V34Q94 40 94 54V86Q94 94 86 94H44Q36 94 36 86V54Q36 40 54 34Z" fill="#a3247a" shade="M80 30H98V98H74Q86 66 80 30Z" light="M43 56Q44 46 52 42L54 46Q49 50 49 58V82H43Z" width={4} />
      <Shape d="M50 6H80V22H50Z" fill="#dfe5ee" width={4} />
      <Group x={66} y={66} scale={0.95}><Shape d={BOLT} fill="#ffe14a" width={3} /></Group>
    </>
  ),
  "tornado-shake": (
    <>
      <Shape d="M24 8Q60-4 98 8Q104 18 88 22Q96 30 82 34Q86 42 74 46H48Q34 42 40 34Q24 32 34 22Q16 18 24 8Z" fill="#ffd3e6" shade="M72 0H108V50H64Q84 24 72 0Z" width={4} />
      <Ink strokes={[[30, 12, 60, 24, 92, 12], [38, 25, 60, 34, 84, 25], [44, 37, 60, 43, 76, 37]]} width={4} />
      <Shape d="M36 46H86L78 86H44Z" fill="#ff8fbe" shade="M72 42H90V90H66Z" light="M44 52H50L54 80H49Z" width={4} />
      <Shape d="M38 86H84V94H38Z" fill="#dfe5ee" width={4} />
      <circle cx="102" cy="30" r="6" fill="#e8413a" stroke={INK} strokeWidth="3" />
      <Ink strokes={[[102, 24, 104, 16, 112, 14], [12, 30, 20, 36, 30, 34], [12, 44, 22, 50, 34, 44]]} width={3} />
    </>
  ),
};

export const FoodDrawing = memo(function FoodDrawing({ food }: { food: string }) {
  const drawing = DRAWINGS[modelOf(food).model];
  return drawing ? (
    <svg className="item-drawing" viewBox="-60 -4 120 104" aria-hidden="true">
      <Finished finish={foodFinishOf(food)} slot="food"><g transform="translate(-60 0)">{drawing}</g></Finished>
    </svg>
  ) : null;
});
