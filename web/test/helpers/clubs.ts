import type { Club, ClubBadge, ClubCard } from "../../../server/src/api.ts";
import { CLUBS } from "../../../server/src/content/clubs.ts";
import { FORMATION } from "../../../server/src/game/formation.ts";

/** A club run by the game. */
export const badge = (game: string, side = 1): ClubBadge => ({ game, side, name: null, crest: CLUBS[game]! });
export const card = (game: string, id = 1): ClubCard => ({ ...badge(game), id, members: 1, open: true, league: { level: 2, division: 1, rank: 5 } });

/** A club run by players. */
export const SQUIRRELS: ClubCard = { id: 50, game: null, side: 1, name: "Squirrel Rovers", crest: { shape: 1, colours: 2, symbol: "anchor" }, members: 3, open: true, league: { level: 2, division: 1, rank: 5 } };

const person = (id: number, nickname: string, role: Club["people"][number]["role"] = "member"): Club["people"][number] =>
  ({ id, number: id, nickname, position: "defender", talent: 60 + id, role, active: true });

/** As seen by someone who does not belong to it. */
export const visited = (club: ClubCard, changes: Partial<Club> = {}): Club => ({
  ...club,
  you: null,
  asked: false,
  waitUntil: null,
  people: [person(1, "Ada", "president"), person(2, "Bo", "captain"), { ...person(3, "Cy"), active: false }],
  substitutes: [],
  levels: { stadium: 1, coach: 0, manager: 0 },
  formation: "4-3-3",
  eleven: Array.from({ length: 11 }, () => null),
  season: { played: 2, won: 1, drawn: 0, lost: 1, scored: 3, conceded: 4, points: 3, results: [
    { match: 71, at: "2027-01-04T11:30:00.000Z", home: true, opponent: badge("nap"), score: [3, 1] },
    { match: 70, at: "2027-01-03T19:30:00.000Z", home: false, opponent: badge("mud"), score: [0, 3] },
  ] },
  inside: null,
  ...changes,
});

/** As seen by one of its members. */
export const joined = (club: ClubCard, role: Club["people"][number]["role"] = "member", changes: Partial<Club> = {}): Club => visited(club, {
  you: { role, hired: false },
  people: [person(1, "Ada", role === "president" ? "member" : "president"), { ...person(9, "Zoé", role), position: "forward" }],
  substitutes: [1, 2, 3, 4, 5, 6, 7, 8].map((place) => ({ place, number: 20 + place, name: `Gigi Ketchup ${place}`, position: FORMATION[place]!, talent: 16 })),
  season: null,
  inside: {
    coins: 320,
    prices: { stadium: 560, coach: 500, manager: 500 },
    stars: 2,
    movements: [],
    tactic: "balanced",
    lineup: Array.from({ length: 11 }, () => ({ id: null, wished: false, strength: 10 })),
    requests: role === "member" ? null : [],
    tailors: [],
  },
  ...changes,
});
