import type { Match, MatchSide } from "../../../server/src/api.ts";
import { FORMATION } from "../../../server/src/game/formation.ts";
import { badge } from "./clubs.ts";

const side = (club: string, name: string): MatchSide =>
  ({ club: badge(club), players: FORMATION.map((position, index) => ({ name: `${name} ${index}`, number: index + 1, position })) });

const home = side("nap", "Home");
home.players[8] = { name: "Zoé", number: 27, position: "forward" };

/** Zoé's welcome match, ten seconds after kick-off. */
export const MATCH: Match = {
  id: 7,
  now: "2027-01-04T12:00:10.000Z",
  kickOff: "2027-01-04T12:00:00.000Z",
  endsAt: "2027-01-04T12:01:00.000Z",
  home,
  away: side("mud", "Away"),
  you: { side: "home", place: 8 },
  league: null,
  score: [0, 0],
  opening: 1,
  halfTime: null,
  moments: [{ minute: 9, side: "away", action: "save", line: 1, actor: 9, rival: 0 }],
  nextAt: "2027-01-04T12:00:20.000Z",
  next: { side: "home", actor: 8, at: "2027-01-04T12:00:20.000Z" },
  end: null,
};

/** Then Zoé scores. */
export const GOAL: Match = {
  ...MATCH,
  now: "2027-01-04T12:00:20.000Z",
  score: [1, 0],
  moments: [...MATCH.moments, { minute: 30, side: "home", action: "goal", line: 3, actor: 8, rival: 0 }],
  nextAt: "2027-01-04T12:01:00.000Z",
  next: null,
};

/** And her club wins. */
export const OVER: Match = {
  ...GOAL,
  now: "2027-01-04T12:01:00.000Z",
  halfTime: 1,
  nextAt: null,
  end: {
    line: 5,
    grades: [[6.5, 6, 6, 5.5, 6, 6, 7, 6, 8.5, 6, 6], [5, 6, 6, 5.5, 6, 6, 7, 6, 4, 6, 6]],
    possession: [57, 43],
    duels: [
      [[0, 0], [3, 2], [6, 1], [2, 2], [3, 3], [4, 2], [2, 3], [1, 2], [5, 3], [2, 2], [1, 3]],
      [[0, 0], [2, 3], [1, 5], [3, 2], [2, 2], [2, 3], [3, 2], [3, 3], [2, 4], [3, 2], [2, 3]],
    ],
    reward: { coins: 30, popularity: 12 },
  },
};
