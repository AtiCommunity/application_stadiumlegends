/** The player in the middle of something. What moves, and how, is in `activities.css`. */
import type { ReactElement, ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import type { Look } from "../../../server/src/look.ts";
import { LimbsContext, type Held, type Pose } from "../character/body.tsx";
import { Drawing } from "../character/Character.tsx";
import { Group, INK, Shape } from "../character/ink.tsx";
import type { Tier } from "../tiers.ts";
import { shirtOn } from "../matches/shirts.ts";

/** Who does it. */
export type Actor = Pick<Player, "nickname" | "look" | "club" | "number">;

/** Where something goes on, and what the player does there. Both grow serious with the tier. */
export interface Staging {
  Place(props: { tier: Tier }): ReactElement;
  Scene(props: { player: Actor; tier: Tier }): ReactElement;
}

/** Draws its content around x,y, and moves it around that point. `motion`: a class of `activities.css`. */
export function Moving({ x = 0, y = 0, motion, children }: { x?: number; y?: number; motion: string; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}><g className={motion}>{children}</g></g>;
}

/** Things in the hands keep the size of the scene. Around the palm, 0,1 goes away from the shoulder. */
const grip = ({ left, right }: Held): Held => ({ left: left && <Group scale={1 / 0.68}>{left}</Group>, right: right && <Group scale={1 / 0.68}>{right}</Group> });

/** One for each tier: the one who was there, the sports teacher, the one with a diploma, the one who is on television. */
const COACHES: readonly { look: Look; shirt: readonly [string, string]; wears?: ReactNode }[] = [
  { look: { skin: 1, head: 3, eyes: 2, nose: 1, mouth: 3, ears: 2, hair: 2, hairColor: 4, facialHair: 1 }, shirt: ["#ffe14d", "#d9a50f"] },
  {
    look: { skin: 1, head: 2, eyes: 0, nose: 2, mouth: 0, ears: 0, hair: 1, hairColor: 4, facialHair: 4 },
    shirt: ["#4fae6c", "#2c7a46"],
    wears: (
      <>
        <Cap fill="#3f9a28" peak="#2c7a1c" />
        <path d="M140 316Q150 348 160 356Q170 348 180 316" fill="none" stroke={INK} strokeWidth="5" />
        <Shape d="M149 356H175V364H168A10 10 0 1 1 149 364Z" fill="#c4ccd8" width={4} />
      </>
    ),
  },
  {
    look: { skin: 4, head: 2, eyes: 3, nose: 0, mouth: 0, ears: 2, hair: 1, hairColor: 1, facialHair: 7 },
    shirt: ["#3a66cc", "#1f3d8a"],
    wears: (
      <>
        <path d="M141 316L160 370L179 316" fill="none" stroke="#ffcf33" strokeWidth="5" />
        <Shape d="M149 368H171V394H149Z" fill="#fff" width={4}><path d="M149 368H171V376H149Z" fill="#1747b0" /></Shape>
      </>
    ),
  },
  {
    look: { skin: 5, head: 0, eyes: 5, nose: 2, mouth: 0, ears: 0, hair: 1, hairColor: 1, facialHair: 3 },
    shirt: ["#39405a", "#171b2a"],
    wears: (
      <>
        <path d="M70 190C60 24 260 24 250 190" fill="none" stroke={INK} strokeWidth="11" /><path d="M70 190C60 24 260 24 250 190" fill="none" stroke="#5b6780" strokeWidth="5" />
        <Shape d="M54 172H82V226H54Z" fill="#3a4152" width={4} />
        <path d="M68 226Q74 282 112 280" fill="none" stroke={INK} strokeWidth="7" /><circle cx="116" cy="280" r="8" fill="#35d0ff" stroke={INK} strokeWidth="4" />
        <Shape d="M145 312H175L160 350Z" fill="#fff" width={4} /><Shape d="M155 322H165L168 366L160 376L152 366Z" fill="#35d0ff" width={3.5} />
      </>
    ),
  },
];

function Cap({ fill, peak }: { fill: string; peak: string }) {
  return (
    <Group x={160} y={98}>
      <Shape d="M-84 6C-84-54-46-78 0-78C46-78 84-54 84 6Q0-18-84 6Z" fill={fill} shade="M34-84H94V12H46Z" />
      <Shape d="M-96 8Q0-28 96 8Q104 26 84 24Q0-2-84 24Q-104 26-96 8Z" fill={peak} width={5} />
    </Group>
  );
}

/** Where the soles are: 160,505 before it is scaled. */
export function Coach({ motion, tier }: { motion: string; tier: Tier }) {
  const { look, shirt, wears } = COACHES[tier]!;
  return (
    <g className={motion}>
      <g transform="scale(.82) translate(-160 -505)">
        <LimbsContext value={{}}><Drawing look={look} shirt={{ cloth: shirt }} /></LimbsContext>
        {wears}
      </g>
    </g>
  );
}

/** Over the shirt of those who work: nothing, a label, a pass, a waistcoat and a bow tie. */
const BADGES: readonly ReactNode[] = [
  null,
  <Shape d="M188 334H216V350H188Z" fill="#fff" width={4}><path d="M188 334H216V341H188Z" fill="#e8413a" /></Shape>,
  <>
    <path d="M141 316L160 374L179 316" fill="none" stroke="#e8413a" strokeWidth="6" />
    <Shape d="M147 372H173V404H147Z" fill="#fff" width={4}><path d="M147 372H173V382H147Z" fill="#1747b0" /></Shape>
  </>,
  <>
    <Shape d="M124 318L146 312L160 356L174 312L196 318Q202 370 204 420L160 428L116 420Q118 370 124 318Z" fill="#2b3350" shade="M176 300H210V430H182Z" width={4}>
      <path d="M160 356V430" stroke={INK} strokeWidth="4" />
    </Shape>
    <path d="M168 376h.1M168 396h.1" stroke="#ffcf33" strokeWidth="8" strokeLinecap="round" />
    <Shape d="M160 322L140 311V335ZM160 322L180 311V335Z" fill="#ffcf33" width={4} />
  </>,
];

interface ActProps {
  player: Actor;
  /** How the player moves, around the soles, and what the arms and legs do. */
  motion: string;
  behind?: ReactNode;
  /** Drawn on the player, and moving with them. */
  worn?: ReactNode;
  /** At work: what the job gives its people to wear, which depends on the tier. */
  badge?: Tier;
  /** In the hands, left and right as seen on the screen. */
  held?: Held;
  /** In front of the player. */
  children?: ReactNode;
}

/** The ground is at 505, the player around 160: there is room for a partner on the right. */
export function Act({ player, motion, behind, worn, badge = 0, held = {}, children }: ActProps) {
  return (
    <svg className="act" viewBox="-130 -16 580 540" role="img" aria-label={player.nickname}>
      {behind}
      <Moving x={160} y={505} motion={motion}>
        <g className="performer" transform="translate(-160 -505)">
          <LimbsContext value={grip(held)}><Drawing look={player.look} shirt={shirtOn(player)} /></LimbsContext>
          {BADGES[badge]}
          {worn}
        </g>
      </Moving>
      {children}
    </svg>
  );
}

interface StillProps {
  player: Actor;
  pose: Pose;
  /** The face they make: see `face.tsx`. The rest of the head is theirs. */
  face: Pick<Look, "eyes" | "mouth">;
  /** Around the soles, and how far from the usual place. */
  lean?: number;
  x?: number;
  up?: number;
  behind?: ReactNode;
  children?: ReactNode;
}

/** The player caught in the middle of something: nothing moves. Same frame as `Act`. */
export function Still({ player, pose, face, lean = 0, x = 0, up = 0, behind, children }: StillProps) {
  return (
    <svg className="act still" viewBox="-130 -26 580 544" role="img" aria-label={player.nickname}>
      {behind}
      <g transform={`translate(${x} ${-up}) rotate(${lean} 160 505)`}>
        <LimbsContext value={{ pose }}><Drawing look={{ ...player.look, ...face }} shirt={shirtOn(player)} /></LimbsContext>
      </g>
      {children}
    </svg>
  );
}
