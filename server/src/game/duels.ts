import type { Position } from "../look.ts";
import { SETTINGS } from "./settings.ts";

/** What a player won, then lost. */
export type Duels = [won: number, lost: number];

/** The chance that `own` beats `other`, when equals have the chance `even`. */
export function duel(own: number, other: number, even: number): number {
  const { weight, maxRatio } = SETTINGS.match;
  // One more point each keeps a side without any strength in the game.
  const ratio = Math.min(maxRatio, Math.max(1 / maxRatio, (own + 1) / (other + 1)));
  const odds = even / (1 - even) * ratio ** weight;
  return odds / (1 + odds);
}

export interface Fighters {
  position: Position;
  /** With what the numbers and the tactic do to their line. */
  strength: number;
}

/** Who meets whom: attackers the defenders across, midfielders each other. */
const MEETINGS = [["forward", "defender"], ["midfielder", "midfielder"], ["defender", "forward"]] as const;

/** The duels between the chances, which change nothing to the score. Goalkeepers have none. */
export function playDuels(teams: [Fighters[], Fighters[]], random: () => number): [Duels[], Duels[]] {
  const { min, max } = SETTINGS.match.duels;
  const below = (count: number) => Math.floor(random() * count);
  const places = teams.map((team) => (position: Position) => team.flatMap((player, place) => (player.position === position ? [place] : [])));
  const pick = (values: number[]) => values[below(values.length)]!;
  const tally = (team: Fighters[]) => team.map((): Duels => [0, 0]);
  const results: [Duels[], Duels[]] = [tally(teams[0]), tally(teams[1])];
  for (let left = min + below(max - min + 1); left > 0; left--) {
    const meeting = MEETINGS[below(MEETINGS.length)]!;
    const home = pick(places[0]!(meeting[0]));
    const away = pick(places[1]!(meeting[1]));
    const won = random() < duel(teams[0][home]!.strength, teams[1][away]!.strength, 0.5);
    results[0][home]![won ? 0 : 1]++;
    results[1][away]![won ? 1 : 0]++;
  }
  return results;
}
