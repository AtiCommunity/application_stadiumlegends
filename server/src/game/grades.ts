import { clubBonus, type Levels } from "./club.ts";
import type { Lineup, Moment } from "./match.ts";
import { SETTINGS } from "./settings.ts";

export type Result = "win" | "draw" | "loss";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** A grade from 1 to 10 by halves for every player: the result, their own moments, their strength and some luck. */
export function gradePlayers(lineups: [Lineup, Lineup], moments: Moment[], score: [number, number], random: () => number): [number[], number[]] {
  const { ordinary, win, loss, actor, rival, form, maxForm, luck } = SETTINGS.grade;
  const average = mean(lineups.flatMap(({ players }) => players.map(({ strength }) => strength)));
  const grade = (team: 0 | 1) => {
    const lead = score[team] - score[team === 0 ? 1 : 0];
    const side = team === 0 ? "home" : "away";
    return lineups[team].players.map(({ strength }, index) => {
      let value = ordinary + (lead > 0 ? win : lead < 0 ? loss : 0) + luck * (2 * random() - 1);
      if (average > 0) value += clamp(form * (strength / average - 1), -maxForm, maxForm);
      for (const moment of moments) {
        if (moment.side === side && moment.actor === index) value += actor[moment.action];
        if (moment.side !== side && moment.rival === index) value += rival[moment.action];
      }
      return clamp(Math.round(value * 2) / 2, 1, 10);
    });
  };
  return [grade(0), grade(1)];
}

/** What a match brings to a player who was selected, with the levels of their club. */
export const matchReward = (grade: number, result: Result, levels?: Levels): { coins: number; popularity: number } => ({
  coins: Math.round(SETTINGS.reward.coins[result] * (1 + clubBonus(levels?.stadium ?? 0))),
  popularity: Math.round((Math.round(grade) + (result === "win" ? SETTINGS.reward.winPopularity : 0)) * (1 + clubBonus(levels?.manager ?? 0))),
});
