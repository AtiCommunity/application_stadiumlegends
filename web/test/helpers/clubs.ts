import type { ClubBadge, ClubCard } from "../../../server/src/api.ts";
import { CLUBS } from "../../../server/src/content/clubs.ts";

/** A club run by the game. */
export const badge = (game: string, side = 1): ClubBadge => ({ game, side, name: null, crest: CLUBS[game]! });
export const card = (game: string): ClubCard => ({ ...badge(game), id: 1, members: 1, open: true });
