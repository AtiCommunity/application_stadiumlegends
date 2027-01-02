import type { ClubBadge, Match, Player } from "../../../server/src/api.ts";
import { COLOURS, SHIRT_COLOURS } from "../../../server/src/content/clubs.ts";
import type { Colours, Kit } from "../character/kit.tsx";
import type { Side } from "./passages.ts";

const [WHITE, BLACK] = SHIRT_COLOURS.slice(-2) as [Colours, Colours];
const GREY: Colours = ["#8d97a8", "#657083"];

/** What the players of a club wear: the shirt it designed, or the colours of its crest. */
export function shirtOf({ crest, shirt }: ClubBadge): Kit {
  if (!shirt) return { cloth: COLOURS[crest?.colours ?? -1] ?? GREY };
  return { cloth: SHIRT_COLOURS[shirt.colours]!, trim: SHIRT_COLOURS[shirt.trim]!, pattern: shirt.pattern };
}

/** The same on a player, with their number. Without a club, a plain shirt. */
export const shirtOn = ({ club, number }: Pick<Player, "club" | "number">): Kit => ({ ...club ? shirtOf(club) : { cloth: GREY }, ...number !== null && { number } });

/** The shirts of both sides. Two clubs in the same colour: the visitors change. */
export function shirts({ home, away }: Match): Record<Side, Kit> {
  const own = shirtOf(home.club);
  const other = away.club.crest || away.club.shirt ? shirtOf(away.club) : { cloth: WHITE };
  const spare = own.cloth[0] === WHITE[0] ? BLACK : WHITE;
  return { home: own, away: own.cloth[0] === other.cloth[0] ? { cloth: spare } : other };
}
