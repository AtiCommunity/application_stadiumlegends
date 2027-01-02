/** The player in the middle of something. What moves, and how, is in `activities.css`. */
import type { ReactElement, ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import { Drawing } from "../character/Character.tsx";
import { shirtOf } from "../matches/shirts.ts";

/** Who does it. */
export type Actor = Pick<Player, "nickname" | "look" | "club">;

/** Where something goes on, and what the player does there. */
export interface Staging {
  Place(): ReactElement;
  Scene(props: { player: Actor }): ReactElement;
}

/** Draws its content around x,y, and moves it around that point. `motion`: a class of `activities.css`. */
export function Moving({ x = 0, y = 0, motion, children }: { x?: number; y?: number; motion: string; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}><g className={motion}>{children}</g></g>;
}

interface ActProps {
  player: Actor;
  /** How the player moves, around the soles. */
  motion: string;
  behind?: ReactNode;
  /** Drawn on the player, and moving with them. */
  worn?: ReactNode;
  /** In front of the player. */
  children?: ReactNode;
}

/** The ground is at 505, the player around 160: there is room for a partner on the right. */
export function Act({ player, motion, behind, worn, children }: ActProps) {
  return (
    <svg className="act" viewBox="-130 -16 580 540" role="img" aria-label={player.nickname}>
      {behind}
      <Moving x={160} y={505} motion={motion}>
        <g transform="translate(-160 -505)">
          <Drawing look={player.look} shirt={shirtOf(player.club)} />
          {worn}
        </g>
      </Moving>
      {children}
    </svg>
  );
}
