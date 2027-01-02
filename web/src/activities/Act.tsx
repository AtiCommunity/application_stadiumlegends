/** The player in the middle of something. What moves, and how, is in `activities.css`. */
import type { ReactElement, ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import type { Look } from "../../../server/src/look.ts";
import { LimbsContext, type Held } from "../character/body.tsx";
import { Drawing } from "../character/Character.tsx";
import { Group } from "../character/ink.tsx";
import { shirtOn } from "../matches/shirts.ts";

/** Who does it. */
export type Actor = Pick<Player, "nickname" | "look" | "club" | "number">;

/** Where something goes on, and what the player does there. */
export interface Staging {
  Place(): ReactElement;
  Scene(props: { player: Actor }): ReactElement;
}

/** Draws its content around x,y, and moves it around that point. `motion`: a class of `activities.css`. */
export function Moving({ x = 0, y = 0, motion, children }: { x?: number; y?: number; motion: string; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}><g className={motion}>{children}</g></g>;
}

/** Things in the hands keep the size of the scene. Around the palm, 0,1 goes away from the shoulder. */
const grip = ({ left, right }: Held): Held => ({ left: left && <Group scale={1 / 0.68}>{left}</Group>, right: right && <Group scale={1 / 0.68}>{right}</Group> });

const COACH: Look = { skin: 1, head: 3, eyes: 2, nose: 1, mouth: 3, ears: 2, hair: 2, hairColor: 4, facialHair: 1 };

/** Where the soles are: 160,505 before it is scaled. */
export function Coach({ motion }: { motion: string }) {
  return (
    <g className={motion}>
      <g transform="scale(.82) translate(-160 -505)">
        <LimbsContext value={{}}><Drawing look={COACH} shirt={{ cloth: ["#ffe14d", "#d9a50f"] }} /></LimbsContext>
      </g>
    </g>
  );
}

interface ActProps {
  player: Actor;
  /** How the player moves, around the soles, and what the arms and legs do. */
  motion: string;
  behind?: ReactNode;
  /** Drawn on the player, and moving with them. */
  worn?: ReactNode;
  /** In the hands, left and right as seen on the screen. */
  held?: Held;
  /** In front of the player. */
  children?: ReactNode;
}

/** The ground is at 505, the player around 160: there is room for a partner on the right. */
export function Act({ player, motion, behind, worn, held = {}, children }: ActProps) {
  return (
    <svg className="act" viewBox="-130 -16 580 540" role="img" aria-label={player.nickname}>
      {behind}
      <Moving x={160} y={505} motion={motion}>
        <g className="performer" transform="translate(-160 -505)">
          <LimbsContext value={grip(held)}><Drawing look={player.look} shirt={shirtOn(player)} /></LimbsContext>
          {worn}
        </g>
      </Moving>
      {children}
    </svg>
  );
}
