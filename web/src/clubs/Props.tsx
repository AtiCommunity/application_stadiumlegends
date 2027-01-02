/** What stands on the ground of a club and is pressed: the shirt on a fence, the line-up on a flip chart, the crest on a board. */
import type { Club } from "../../../server/src/api.ts";
import { INK, Ink, Shape } from "../character/ink.tsx";
import type { Kit } from "../character/kit.tsx";
import { Crest } from "../matches/Crest.tsx";
import { Cloth } from "../matches/Jersey.tsx";
import { stageOf } from "./stage.ts";

/** Light and dark side of the posts: wood for a field, steel for a real stadium, gold for a palace. */
const WOOD = ["#b9793f", "#8a5a30"] as const;
const STEEL = ["#c9d3e2", "#8f9bb0"] as const;
const GOLD = ["#ffdf6b", "#f2b21c"] as const;
const postsOf = (level: number) => (stageOf(level) < 4 ? WOOD : stageOf(level) < 9 ? STEEL : GOLD);

export function Fence({ kit, level }: { kit: Kit; level: number }) {
  const [light, dark] = postsOf(level);
  return (
    <svg viewBox="0 0 170 180" aria-hidden="true">
      <Shape d="M0 62L170 52V68L0 78ZM0 126L170 120V136L0 142Z" fill={dark} />
      {[14, 142].map((x) => (
        <Shape key={x} d={`M${x - 11} 180L${x - 9} 36L${x} 24L${x + 10} 36L${x + 12} 180Z`} fill={light} shade={`M${x + 3} 20H${x + 16}V184H${x + 3}Z`}>
          <circle cx={x} cy="62" r="3" fill={INK} /><circle cx={x} cy="128" r="3" fill={INK} />
        </Shape>
      ))}
      {/* The hook goes over the upper rail. */}
      <path d="M78 64V46Q78 34 88 38M50 78L78 62L106 78" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(12 66) rotate(-3 60 0) scale(1.06 1)"><Cloth kit={kit} /></g>
    </svg>
  );
}

export function FlipChart({ level }: { level: number }) {
  const [light, dark] = postsOf(level);
  return (
    <svg viewBox="0 0 130 180" aria-hidden="true">
      <path d="M66 20L84 168" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <Shape d="M24 8L34 10L14 180H2ZM108 8L98 10L116 180H128Z" fill={light} />
      <Shape d="M10 128H120V140H8Z" fill={dark} width={4} />
      <Shape d="M20 16L112 12L120 128L10 130Z" fill="#fffdf2" shade="M96 8H124V134H102Z" />
      <Shape d="M18 8H114V22H18Z" fill={dark} width={4} />
      <path d="M26 74L106 72M66 28L67 124" stroke="#9fb3a4" strokeWidth="3" />
      <circle cx="66" cy="73" r="13" fill="none" stroke="#9fb3a4" strokeWidth="3" />
      <path d="M30 38L40 48M40 38L30 48M86 34L96 44M96 34L86 44M90 88L100 98M100 88L90 98" stroke="#e8413a" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 108Q34 82 52 62M43 64L53 60L55 71" fill="none" stroke="#e8413a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="37" cy="114" r="6" fill="none" stroke="#1747b0" strokeWidth="4" /><circle cx="80" cy="110" r="6" fill="none" stroke="#1747b0" strokeWidth="4" /><circle cx="78" cy="54" r="6" fill="none" stroke="#1747b0" strokeWidth="4" />
    </svg>
  );
}

export function CrestBoard({ crest, level }: { crest: Club["crest"]; level: number }) {
  const [light, dark] = postsOf(level);
  return (
    <>
      <svg viewBox="0 0 170 320" aria-hidden="true">
        <Shape d="M22 100H38V320H22ZM132 100H148V320H132Z" fill={light} shade="M31 90H38V324H31ZM141 90H148V324H141Z" />
        <Shape d="M36 196L60 160H74L36 218ZM134 196L110 160H96L134 218Z" fill={dark} width={4} />
        <Shape d="M6 10L164 4L166 164L4 168Z" fill="#4a3626" shade="M140 0H170V172H144Z">
          <Ink strokes={[[6, 46, 80, 42, 164, 44], [6, 88, 80, 92, 164, 86], [6, 130, 80, 126, 164, 128]]} width={3} />
        </Shape>
        <path d="M6 10L164 4L166 164L4 168Z" fill="none" stroke={light} strokeWidth="5" strokeLinejoin="round" transform="translate(7 7) scale(.918)" />
      </svg>
      <Crest design={crest} />
    </>
  );
}
