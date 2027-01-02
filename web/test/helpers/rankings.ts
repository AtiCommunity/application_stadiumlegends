import type { ClubRanking, League, PlayerRanking } from "../../../server/src/api.ts";
import { badge, card, SQUIRRELS } from "./clubs.ts";

/** Zoé, second of 120, between a player of the game and Ada. */
export const PLAYERS: PlayerRanking = {
  from: 1,
  total: 120,
  you: { rank: 2, change: 3, rival: { nickname: "Toto Patatras", talent: 70, gap: 12 }, guest: false },
  players: [
    { rank: 1, nickname: "Toto Patatras", position: "goalkeeper", talent: 70, club: badge("mud"), fictional: true, seat: { club: 8, place: 0 }, you: false },
    { rank: 2, nickname: "Zoé", position: "forward", talent: 58, club: badge("nap"), fictional: false, seat: null, you: true },
    { rank: 3, nickname: "Ada", position: "defender", talent: 57, club: SQUIRRELS, fictional: false, seat: null, you: false },
  ],
};

const NAMES = ["mud", "nap", "goat", "iron", "kite", "moth", "mole", "gnome", "scarf", "cheese", "bench", "snail", "candle", "cactus", "wheelbarrow"];

/** A table where Zoé's club is second. Sixteen clubs: the first two go up, the last four go down. */
export const LEAGUE: League = {
  level: 2, division: 1, levels: 3, round: 12, rounds: 105, endsAt: "2027-02-01T03:00:00.000Z",
  places: [...NAMES.map((name, index) => card(name, index === 1 ? 1 : index + 100)), SQUIRRELS].map((club, index) => ({
    club: { ...club, league: { level: 2, division: 1, rank: index + 1 } },
    rank: index + 1, points: 36 - 2 * index, played: 12, won: 12 - index > 0 ? 12 - index : 0, drawn: index > 11 ? 0 : index, lost: 0, scored: 30 - index, conceded: 10 + index,
    zone: index < 2 ? "up" : index > 11 ? "down" : null,
  })),
};

export const CLUB_RANKING: ClubRanking = {
  from: 1, total: 48, yours: 2, clubs: LEAGUE.places.map(({ club, rank, points }) => ({ ...club!, rank, points })),
};
