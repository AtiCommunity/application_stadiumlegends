/** The job agency: a wall that has seen better days, and someone behind the counter. */
import type { Look } from "../../../server/src/look.ts";
import { Portrait } from "./Character.tsx";
import { Ink, INK, Shape } from "./ink.tsx";

/** Nobody has ever seen this person away from the counter. */
const CLERK: Look = { skin: 1, head: 4, eyes: 4, nose: 3, mouth: 1, ears: 1, hair: 6, hairColor: 6, facialHair: 0 };

export function Office() {
  return (
    <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="520" fill="#b9a98a" />
      <path d="M0 0H800V90Q600 70 420 96T0 84Z" fill="#8f8168" opacity=".45" />
      <path d="M0 340H800V520H0Z" fill="#7d6a4c" />
      <path d="M0 340H800" stroke={INK} strokeWidth="4" />
      <g transform="translate(560 120)">
        <Shape d="M0 0H170V300H0Z" fill="#7f93a8" shade="M110-4H176V304H110Z" />
        {[14, 108, 202].map((y) => (
          <g key={y}>
            <Shape d={`M14 ${y}H156V${y + 82}H14Z`} fill="#94a9bf" width={4} />
            <path d={`M66 ${y + 34}H104V${y + 46}H66Z`} fill="#dfe5ee" stroke={INK} strokeWidth="3" />
          </g>
        ))}
        <Shape d="M30 112L92 84L120 128L60 140Z" fill="#fff6dc" width={3} />
      </g>
      <g transform="translate(270 70) rotate(-4)">
        <Shape d="M0 0H150V180H0Z" fill="#fff6dc" width={4} />
        <path d="M20 24H130V104H20Z" fill="#8ecbff" stroke={INK} strokeWidth="3" />
        <path d="M44 96Q75 30 106 96" fill="none" stroke={INK} strokeWidth="6" />
        <Ink strokes={[[24, 124, 75, 120, 126, 124], [24, 142, 75, 138, 126, 142], [24, 160, 60, 156, 90, 160]]} width={4} />
      </g>
      <path d="M90 0V70" stroke={INK} strokeWidth="5" />
      <Shape d="M40 110Q44 66 90 66Q136 66 140 110Z" fill="#3f9a28" shade="M96 60H150V116H96Z" />
    </svg>
  );
}

/** Behind the counter. */
export function Clerk() {
  return (
    <>
      <Portrait look={CLERK} outfit={{ shirt: "printed-tuxedo", accessory: "office-tie" }} />
      <Desk />
    </>
  );
}

function Desk() {
  return (
    <svg className="desk" viewBox="0 0 200 74" aria-hidden="true">
      <Shape d="M-10 14H210V90H-10Z" fill="#a5622f" shade="M-10 44H210V90H-10Z" width={4} />
      <Shape d="M-10 6H210V20H-10Z" fill="#c9803f" width={4} />
      <Shape d="M22-14H52V8H22Z" fill="#fff" width={3} shade="M40-16H56V10H40Z" />
      <path d="M52-9Q64-9 62-1Q60 5 52 3" fill="none" stroke={INK} strokeWidth="3.5" />
      <Shape d="M118 2L168-2L170 5L120 9Z" fill="#fff6dc" width={3} />
      <path d="M70 34H130V60H70Z" fill="#fff6dc" stroke={INK} strokeWidth="3" />
      <circle cx="86" cy="45" r="3" fill={INK} /><circle cx="114" cy="45" r="3" fill={INK} />
      <path d="M84 56Q100 46 116 56" fill="none" stroke={INK} strokeWidth="3.5" />
    </svg>
  );
}
