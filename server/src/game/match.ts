import { OPEN_PLAY } from "../content/commentary.ts";
import type { Position } from "../look.ts";
import { duel, playDuels, type Duels } from "./duels.ts";
import { FORMATION } from "./formation.ts";
import { gradePlayers } from "./grades.ts";
import { createRandom } from "./random.ts";
import { SETTINGS } from "./settings.ts";
import type { Styles } from "./styles.ts";
import type { Tactic } from "./tactics.ts";

/** Eleven players, in the order of their formation. */
export interface Lineup {
  players: ({ name: string; number?: number; position: Position; strength: number } & Partial<Styles>)[];
  /** Balanced without it. */
  tactic?: Tactic;
}

export const ACTIONS = ["goal", "save", "miss", "block", "woodwork"] as const;
export type Action = (typeof ACTIONS)[number];

export interface Moment {
  minute: number;
  /** The side that attacks. */
  side: "home" | "away";
  action: Action;
  /** Which line of commentary tells it. */
  line: number;
  /** The player who attacks, as an index in the line-up of `side`. */
  actor: number;
  /** The one who faces them, as an index in the other line-up. */
  rival: number;
  /** When the chance is a free kick: which defender made the foul on the actor, as an index in the other line-up, and the line that tells it. */
  foul?: { by: number; line: number };
}

export interface PlayedMatch {
  moments: Moment[];
  score: [number, number];
  grades: [number[], number[]];
  /** In percent. Matches played before duels were counted have neither. */
  possession?: [number, number];
  /** For each player, in the order of the line-up. */
  duels?: [Duels[], Duels[]];
  opening: number;
  halfTime: number;
  final: number;
}

/** Where the players of each line are, and what its numbers and the tactic do to its strength. */
function linesOf({ players, tactic = "balanced" }: Lineup) {
  const line = (position: keyof typeof SETTINGS.match.numbers) => {
    const places = players.flatMap((player, index) => (player.position === position ? [index] : []));
    const usual = FORMATION.filter((other) => other === position).length;
    return { places, edge: 1 + SETTINGS.match.numbers[position] * (places.length - usual) + SETTINGS.match.tactics[tactic][position] };
  };
  return { goalkeeper: players.findIndex(({ position }) => position === "goalkeeper"), defender: line("defender"), midfielder: line("midfielder"), forward: line("forward") };
}

/** Plays a whole match. The same line-ups and seed always give the same one. */
export function playMatch(home: Lineup, away: Lineup, seed: string): PlayedMatch {
  const rules = SETTINGS.match;
  const random = createRandom(seed);
  const below = (count: number) => Math.floor(random() * count);
  const pick = <T>(values: readonly T[]): T => values[below(values.length)]!;
  const numbers = (count: number) => Array.from({ length: count }, (_, index) => index);
  /** Takes a value out of a list, so that it is never drawn again. */
  const take = (values: number[]) => values.splice(below(values.length), 1)[0]!;

  const lines = [linesOf(home), linesOf(away)] as const;
  const midfield = ({ players }: Lineup, { midfielder: { places, edge } }: ReturnType<typeof linesOf>) =>
    places.reduce((sum, index) => sum + players[index]!.strength, 0) / places.length * edge;
  const homeAttacks = duel(midfield(home, lines[0]), midfield(away, lines[1]), 0.5);
  const score: [number, number] = [0, 0];
  const linesLeft = Object.fromEntries(ACTIONS.map((action) => [action, numbers(rules.lines)])) as Record<Action, number[]>;

  function attack(): Omit<Moment, "minute" | "line"> {
    const team = random() < homeAttacks ? 0 : 1;
    const [own, other] = team === 0 ? [home, away] : [away, home];
    const [attacking, defending] = team === 0 ? lines : [lines[1], lines[0]];
    const actor = pick(attacking[random() < rules.forwards ? "forward" : "midfielder"].places);
    const attacker = own.players[actor]!.strength * attacking.forward.edge;
    const defender = pick(defending.defender.places);
    const { goalkeeper } = defending;
    // The more defenders, the harder to beat each of them and the goalkeeper behind them.
    const resists = (place: number) => other.players[place]!.strength * defending.defender.edge;
    const told = (action: Action, rival: number) => ({ side: team === 0 ? "home" as const : "away" as const, action, actor, rival });

    const passing = rules.passing[own.players[actor]!.passingStyle ?? "mixed"];
    const tackling = rules.tackling[other.players[defender]!.tacklingStyle ?? "normal"];

    if (random() < duel(resists(defender), attacker, rules.block + passing.block + tackling.block)) return told("block", defender);
    const shot = random();
    const miss = rules.miss + passing.miss;
    if (shot < miss) return told("miss", goalkeeper);
    if (shot < miss + rules.woodwork) return told("woodwork", goalkeeper);
    const scores = random() < duel(attacker, resists(goalkeeper), rules.goal + tackling.goal);
    return told(scores && score[team] < rules.maxGoals ? "goal" : "save", goalkeeper);
  }

  const minutesLeft = numbers(90).map((index) => index + 1);
  const count = rules.moments.min + below(rules.moments.max - rules.moments.min + 1);
  const minutes = numbers(count).map(() => take(minutesLeft)).toSorted((a, b) => a - b);
  const moments = minutes.map((minute): Moment => {
    let played = attack();
    while (linesLeft[played.action].length === 0) played = attack();
    if (played.action === "goal") score[played.side === "home" ? 0 : 1]++;
    return { minute, ...played, line: take(linesLeft[played.action]) };
  });

  // Apart from the rest, so that fouls change neither the chances nor the score.
  const referee = createRandom(`${seed} fouls`);
  const foulLines = numbers(rules.lines);
  for (const moment of moments) {
    const open = OPEN_PLAY[moment.action];
    const [other, { defender }] = moment.side === "home" ? [away, lines[1]] : [home, lines[0]];
    const by = defender.places[Math.floor(referee() * defender.places.length)]!;
    const whistled = referee() < rules.fouls[other.players[by]!.tacklingStyle ?? "normal"];
    if (!open || open.includes(moment.line) || !whistled || foulLines.length === 0) continue;
    moment.foul = { by, line: foulLines.splice(Math.floor(referee() * foulLines.length), 1)[0]! };
  }

  const fighters = ({ players }: Lineup, line: ReturnType<typeof linesOf>) =>
    players.map(({ position, strength }) => ({ position, strength: position === "goalkeeper" ? strength : strength * line[position].edge }));
  const duels = playDuels([fighters(home, lines[0]), fighters(away, lines[1])], createRandom(`${seed} duels`));
  // A tackle that stops a chance is a duel too, and a foul is a duel lost.
  for (const { side, action, actor, rival, foul } of moments) {
    const team = side === "home" ? 0 : 1;
    if (action === "block") {
      duels[team][actor]![1]++;
      duels[1 - team]![rival]![0]++;
    } else if (foul) {
      duels[team][actor]![0]++;
      duels[1 - team]![foul.by]![1]++;
    }
  }
  const won = duels.map((team) => team.reduce((sum, [own]) => sum + own, 0)) as [number, number];
  // The ball belongs to the best midfield and to whoever wins the duels.
  const possession = Math.round(100 * (homeAttacks + won[0] / (won[0] + won[1])) / 2);

  return {
    moments,
    score,
    grades: gradePlayers([home, away], moments, score, random),
    possession: [possession, 100 - possession],
    duels,
    opening: below(rules.breakLines),
    halfTime: below(rules.breakLines),
    final: below(rules.breakLines),
  };
}
