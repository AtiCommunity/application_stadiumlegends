/** Runs what a player does, and shows the result. */
import type pg from "pg";
import type { Progress, Reward } from "../api.ts";
import type { Deps } from "../app.ts";
import { nextDayAt } from "../game/day.ts";
import { popularityLevel } from "../game/popularity.ts";
import { SETTINGS } from "../game/settings.ts";
import { talent } from "../game/skills.ts";
import { comboHundredths, nextInCombo } from "../game/training.ts";
import { collect, offersOf, trainingsOf } from "./activity.ts";
import { settleMatches } from "../matches/settle.ts";
import { readCard } from "../clubs/read.ts";
import { readNextMatch } from "../leagues/read.ts";
import { readStanding } from "../rankings/read.ts";
import { giveDaily, isGiftWaiting } from "./daily.ts";
import { createMedian } from "./median.ts";
import { changeState, type PlayerState } from "./player.ts";
import { isTrophyWaiting, payTrophies } from "./trophies.ts";

/** What only a visit gives. */
type Given = Pick<Progress, "daily" | "trophies">;

export type Actions = ReturnType<typeof createActions>;

export function createActions(deps: Deps) {
  const { pool } = deps;
  const medianAt = createMedian(pool);

  const isBehind = (state: PlayerState, median: number | null) => median !== null && state.talentPoints < median;

  async function show(state: PlayerState, reward: Reward | null, now: Date, given: Given = { daily: null, trophies: [] }): Promise<Progress> {
    const [median, nextMatch, club, standing, trophyWaiting] = await Promise.all([
      medianAt(now), readNextMatch(pool, state.accountId, now), readCard(pool, state.accountId), readStanding(pool, state.accountId, "all", now),
      isTrophyWaiting(pool, state.accountId),
    ]);
    const behind = isBehind(state, median);
    const level = popularityLevel(state.popularity);
    const { activity } = state;
    const times = activity && { startedAt: activity.startedAt.toISOString(), endsAt: activity.endsAt.toISOString() };
    return {
      now: now.toISOString(),
      nextDayAt: nextDayAt(now).toISOString(),
      coins: state.coins,
      stars: state.stars,
      energy: state.energy,
      physioVisits: state.physioVisits,
      skills: state.skills,
      talent: talent(state.talentPoints),
      popularity: { level, points: state.popularity, next: SETTINGS.popularity[level] ?? null },
      activity: activity && times && (activity.kind === "job"
        ? { kind: "job", job: activity.subject, coins: activity.coins, ...times }
        : { kind: "training", skill: activity.subject, ...times }),
      reward,
      ...given,
      waiting: trophyWaiting || isGiftWaiting(state, now),
      match: state.match && { ...state.match, endsAt: state.match.endsAt.toISOString() },
      nextMatch,
      league: club?.league ?? null,
      standing,
      jobs: offersOf(state),
      trainings: trainingsOf(state, behind),
      combo: { count: state.trainingCombo, nextPercent: nextInCombo(state.position, state.trainingLast) ? comboHundredths(state.trainingCombo + 1) : 0 },
    };
  }

  type Action<T> = (client: pg.PoolClient, state: PlayerState, now: Date, behind: boolean) => Promise<T>;

  /** Collects what is finished, then runs `action`. A refusal undoes both. */
  async function run<T>(accountId: number, action: Action<T>) {
    const now = deps.now();
    // Read before the transaction: asking for a second connection inside it could wait for ever.
    const median = await medianAt(now);
    const done = await changeState(pool, accountId, now, async (state, client) => {
      const reward = await collect(client, state, now);
      await settleMatches(client, state, now);
      return { reward, result: await action(client, state, now, isBehind(state, median)) };
    });
    return done && { state: done.state, now, ...done.result };
  }

  /** Answers the new progress, with what has just been collected. */
  async function act(accountId: number, action: Action<void> = async () => {}) {
    const done = await run(accountId, action);
    return done && { state: done.state, progress: await show(done.state, done.reward, done.now) };
  }

  /** Gives what was waiting for the player, and answers the new progress. */
  async function visit(accountId: number): Promise<Progress | null> {
    const done = await run(accountId, async (client, state, now): Promise<Given> => ({
      daily: await giveDaily(client, state, now),
      trophies: await payTrophies(client, state, now),
    }));
    return done && show(done.state, done.reward, done.now, done.result);
  }

  return { show, act, visit };
}
