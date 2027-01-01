/** Seasons and leagues: who meets whom, who is ahead, who goes up or down. */
import { dayAfter, gameDay, parisTime } from "./day.ts";
import { SETTINGS } from "./settings.ts";

const { clubs: CLUBS, legs, days, up, down, points } = SETTINGS.league;

/** Seasons change at the same hour as days. */
export const SEASON_HOUR = 4;

/** How many matches each club plays in a season. */
export const ROUNDS = (CLUBS - 1) * legs;

/** The Monday of this game week, as "2027-01-04". */
export function seasonStart(now: Date): string {
  const today = gameDay(now);
  return dayAfter(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
}

/** When the season that started on this day is over, and the next one begins. */
export const seasonEnd = (startsOn: string): Date => parisTime(dayAfter(startsOn, days), SEASON_HOUR);

/** The matches of a round, from 0, between places of a league: the first one is at home. */
export function pairs(round: number): [home: number, away: number][] {
  // All but the last place sit around a table, and everyone moves by one seat at each round.
  const around = CLUBS - 1;
  const turn = round % around;
  const swap = Math.floor(round / around) % 2 === 1;
  return Array.from({ length: CLUBS / 2 }, (_, index) => {
    const one = (turn + index) % around;
    const other = index === 0 ? around : (turn - index + around) % around;
    const home = index === 0 ? turn % 2 === 0 : index % 2 === 1;
    return home !== swap ? [one, other] : [other, one];
  });
}

/** What a place of a league has done since the season started. */
export interface Standing {
  slot: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  scored: number;
  conceded: number;
}

export const pointsOf = ({ won, drawn, lost }: Pick<Standing, "won" | "drawn" | "lost">): number =>
  won * points.win + drawn * points.draw + lost * points.loss;

/** The first one leads. Between equals: goal difference, goals scored, then the oldest place. */
export const sortTable = <T extends Standing>(places: readonly T[]): T[] =>
  places.toSorted((a, b) =>
    pointsOf(b) - pointsOf(a) || (b.scored - b.conceded) - (a.scored - a.conceded) || b.scored - a.scored || a.slot - b.slot);

/** What awaits the club with this rank, from 1, if the season ended now. */
export function zone(level: number, levels: number, rank: number): "up" | "down" | null {
  if (rank <= up && level > 1) return "up";
  return rank > CLUBS - down && level < levels ? "down" : null;
}

export interface Place {
  level: number;
  division: number;
  slot: number;
}

export const leagueKey = ({ level, division }: Omit<Place, "slot">): string => `${level}.${division}`;

/**
 * Who changes place at the end of a season. `tables` gives the slots of each league, by `leagueKey`, the first one leading.
 * The league `n` of a level exchanges with `2n - 1` and `2n` below it: its first two that go down with the best two of the former.
 */
export function moves(tables: ReadonlyMap<string, readonly number[]>, levels: number): { from: Place; to: Place }[] {
  const result: { from: Place; to: Place }[] = [];
  for (let level = 1; level < levels; level++) {
    for (let division = 1; division <= 2 ** (level - 1); division++) {
      const falling = tables.get(leagueKey({ level, division }))!.slice(CLUBS - down);
      falling.forEach((slot, index) => {
        const below = { level: level + 1, division: 2 * division - 1 + Math.floor(index / up) };
        const high = { level, division, slot };
        const low = { ...below, slot: tables.get(leagueKey(below))![index % up]! };
        result.push({ from: low, to: high }, { from: high, to: low });
      });
    }
  }
  return result;
}
