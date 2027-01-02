import { controlOf, goesPast, KINDS, saves, shoots, stops, WAYS, type Kind, type Way } from "./actions.ts";
import { OPEN_PLAY } from "../content/commentary.ts";
import type { Position } from "../look.ts";
import { duel, playDuels, type Duels } from "./duels.ts";
import { FORMATION } from "./formation.ts";
import { gradePlayers } from "./grades.ts";
import { createRandom } from "./random.ts";
import { SETTINGS } from "./settings.ts";
import type { Skills } from "./skills.ts";
import type { Styles } from "./styles.ts";
import type { Tactic } from "./tactics.ts";

/** Eleven players, in the order of their formation. */
export interface Lineup {
  players: ({ name: string; number?: number; position: Position; strength: number; skills?: Skills } & Partial<Styles>)[];
  /** Balanced without it. */
  tactic?: Tactic;
}

export const ACTIONS = ["goal", "save", "miss", "block", "woodwork"] as const;
export type Action = (typeof ACTIONS)[number];

/** What has lines of commentary of its own. */
export type Report = keyof typeof SETTINGS.match.special;

export interface Moment {
  minute: number;
  /** The side that attacks. */
  side: "home" | "away";
  action: Action;
  /** Which line of commentary tells it, among those of this action and of this report. */
  line: number;
  /** Missing for an ordinary attack, and for a block that is not about a goalkeeper. */
  report?: Report;
  /** The player who attacks, as an index in the line-up of `side`. */
  actor: number;
  /** The one who faces them, as an index in the other line-up: the goalkeeper, or whoever stops the attack. */
  rival: number;
  /** How the actor shoots, and how they went past their opponents, or tried to. Matches played before skills had their own effect have neither. */
  kind?: Kind;
  way?: Way;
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
  const controls = [controlOf(home.players), controlOf(away.players)] as const;
  /** The chance that the home side attacks. */
  const attacks = (minute: number) => duel(controls[0](minute) * lines[0].midfielder.edge, controls[1](minute) * lines[1].midfielder.edge, 0.5);
  const score: [number, number] = [0, 0];
  /** The lines not told yet, for each action of each report. */
  const untold = new Map<string, number[]>();
  const linesLeft = ({ action, report }: Pick<Moment, "action" | "report">): number[] => {
    const key = `${report} ${action}`;
    if (!untold.has(key)) untold.set(key, numbers(report ? rules.special[report][action] : rules.lines));
    return untold.get(key)!;
  };

  /** One of these, as often as its share says. */
  const draw = <T>(values: readonly T[], share: (value: T) => number): T => {
    let left = random() * values.reduce((sum, value) => sum + share(value), 0);
    return values.find((value) => (left -= share(value)) < 0) ?? values.at(-1)!;
  };

  function attack(minute: number): Omit<Moment, "minute" | "line"> {
    const team = random() < attacks(minute) ? 0 : 1;
    const [own, other] = team === 0 ? [home, away] : [away, home];
    const [attacking, defending] = team === 0 ? lines : [lines[1], lines[0]];
    const from = draw(["forward", "midfielder", "defender", "goalkeeper"] as const, (line) => rules.attacks[line].often);
    const actor = from === "goalkeeper" ? attacking.goalkeeper : pick(attacking[from].places);
    const attacker = own.players[actor]!;
    const { edge } = attacking.forward;
    const { kinds, meets } = rules.attacks[from];
    const kind = draw(["close", "long", "header", "clearance"] as const, (one) => kinds[one]);
    const report: Report | undefined = kind === "clearance" ? kind : from === "goalkeeper" ? "keeper" : kind === "close" ? undefined : kind;
    const passing = rules.passing[attacker.passingStyle ?? "mixed"];
    const side = team === 0 ? "home" as const : "away" as const;
    /** What this player does best, more often than the rest. */
    const way = draw(WAYS, (one) => 1 + goesPast(attacker, one, 0));

    let hard: number = 0;
    // A clearance flies over everybody.
    for (const line of kind === "clearance" ? [] : ["forward", "midfielder", "defender"] as const) {
      if (random() >= meets[line]) continue;
      // Near the goal, some of those who stand there came back to help.
      const who = line === "defender" ? draw(["defender", "midfielder", "forward"] as const, (one) => (one === "defender" ? 1 - rules.helps.midfielder - rules.helps.forward : rules.helps[one])) : line;
      const rival = pick(defending[who].places);
      const opponent = other.players[rival]!;
      const tackling = rules.tackling[opponent.tacklingStyle ?? "normal"];
      hard = tackling.goal;
      // The more defenders, the harder to beat each of them and the goalkeeper behind them.
      const resists = stops(opponent, way, minute) * (line === "forward" ? 1 : defending[line].edge);
      if (random() < duel(resists, goesPast(attacker, way, minute) * edge, rules.block + passing.block + tackling.block)) {
        return { side, action: "block", actor, rival, kind, way, ...from === "goalkeeper" && { report: "keeper" as const } };
      }
    }
    const { goalkeeper } = defending;
    const told = (action: Action) => ({ side, action, actor, rival: goalkeeper, kind, ...kind !== "clearance" && { way }, ...report && { report } });
    const chances = rules.skills.kinds[kind];
    const shot = random();
    const miss = chances.miss + passing.miss;
    if (shot < miss) return told("miss");
    if (shot < miss + rules.woodwork) return told("woodwork");
    const scores = random() < duel(shoots(attacker, kind, minute) * edge, saves(other.players[goalkeeper]!, kind, minute) * defending.defender.edge, chances.goal + hard);
    return told(scores && score[team] < rules.maxGoals ? "goal" : "save");
  }

  /** The chance of whoever stopped a goalkeeper who went up the pitch. Nobody is left to beat. */
  function emptyGoal({ side, actor, rival }: Moment): Omit<Moment, "minute" | "line"> {
    const team = side === "home" ? 1 : 0;
    const shot = random();
    const { miss } = rules.skills.kinds.empty;
    const action = shot < miss || score[team] >= rules.maxGoals ? "miss" : shot < miss + rules.woodwork ? "woodwork" : "goal";
    return { side: side === "home" ? "away" : "home", action, actor: rival, rival: actor, kind: "empty", report: "empty" };
  }

  const minutesLeft = numbers(90).map((index) => index + 1);
  const count = rules.moments.min + below(rules.moments.max - rules.moments.min + 1);
  const minutes = numbers(count).map(() => take(minutesLeft)).toSorted((a, b) => a - b);
  const moments: Moment[] = [];
  for (const minute of minutes) {
    const before = moments.at(-1);
    let played = before?.report === "keeper" && before.action === "block" && random() < rules.emptyGoal ? emptyGoal(before) : attack(minute);
    while (linesLeft(played).length === 0) played = attack(minute);
    if (played.action === "goal") score[played.side === "home" ? 0 : 1]++;
    moments.push({ minute, ...played, line: take(linesLeft(played)) });
  }

  // Apart from the rest, so that fouls change neither the chances nor the score.
  const referee = createRandom(`${seed} fouls`);
  const foulLines = numbers(rules.lines);
  for (const moment of moments) {
    const open = OPEN_PLAY[moment.action];
    const [other, { defender }] = moment.side === "home" ? [away, lines[1]] : [home, lines[0]];
    const by = defender.places[Math.floor(referee() * defender.places.length)]!;
    const whistled = referee() < rules.fouls[other.players[by]!.tacklingStyle ?? "normal"];
    if (!open || (moment.report ? moment.report !== "long" : open.includes(moment.line)) || !whistled || foulLines.length === 0) continue;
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
  const possession = Math.round(100 * (attacks(45) + won[0] / (won[0] + won[1])) / 2);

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
