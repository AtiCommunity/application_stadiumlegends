/** Runs what a player does, and shows the result. */
import type pg from "pg";
import type { Progress, Reward } from "../api.ts";
import type { Deps } from "../app.ts";
import { nextDayAt } from "../game/day.ts";
import { nextEnergyAt } from "../game/energy.ts";
import { popularityLevel, popularityNeeded } from "../game/popularity.ts";
import { SETTINGS } from "../game/settings.ts";
import { talent } from "../game/skills.ts";
import { comboHundredths, nextInCombo } from "../game/training.ts";
import { offersOf, settleActivity, trainingsOf } from "./activity.ts";
import { readRecord } from "../matches/record.ts";
import { settleMatches } from "../matches/settle.ts";
import { readNews } from "../clubs/chat.ts";
import { countUnread } from "../letters/letters.ts";
import { readCard } from "../clubs/read.ts";
import { readNextMatch } from "../leagues/read.ts";
import { readStanding } from "../rankings/read.ts";
import { showSpin, spin } from "./daily.ts";
import { bonusOf, changeState, type PlayerState } from "./player.ts";
import { restock, restockSnacks } from "./shop.ts";
import { isTrophyWaiting, payTrophies } from "./trophies.ts";

/** What only a visit or a spin gives. */
type Given = Pick<Progress, "daily" | "trophies">;

export type Actions = ReturnType<typeof createActions>;

export function createActions(deps: Deps) {
  const { pool } = deps;

  async function show(state: PlayerState, reward: Reward | null, now: Date, given: Given = { daily: null, trophies: [] }): Promise<Progress> {
    const [nextMatch, club, standing, trophyWaiting, record, news, letters] = await Promise.all([
      readNextMatch(pool, state.accountId, now), readCard(pool, state.accountId), readStanding(pool, state.accountId, now),
      isTrophyWaiting(pool, state.accountId), readRecord(pool, state.accountId, now),
      readNews(pool, state.accountId), countUnread(pool, state.accountId),
    ]);
    const level = popularityLevel(state.popularity);
    const { activity } = state;
    const times = activity && { startedAt: activity.startedAt.toISOString(), endsAt: activity.endsAt.toISOString(), gains: activity.gains };
    return {
      now: now.toISOString(),
      nextDayAt: nextDayAt(now).toISOString(),
      coins: state.coins,
      stars: state.stars,
      energy: Math.floor(state.energy),
      nextEnergyAt: activity && activity.endsAt > now ? null : nextEnergyAt(state.energy, now)?.toISOString() ?? null,
      physioVisits: state.physioVisits,
      physioWaiting: state.physioWaiting,
      trainingsToday: state.trainingsToday,
      skills: state.skills,
      talent: talent(state.talentPoints),
      popularity: { level, points: state.popularity, next: popularityNeeded(level + 1) },
      activity: activity && times && (activity.kind === "job"
        ? { kind: "job", job: activity.subject, coins: activity.coins, ...times }
        : { kind: "training", skill: activity.subject, ...times }),
      reward,
      ...given,
      waiting: trophyWaiting,
      spin: showSpin(state, now),
      match: state.match && { ...state.match, endsAt: state.match.endsAt.toISOString() },
      nextMatch,
      news: { ...news, letters },
      league: club?.league ?? null,
      standing,
      record,
      jobs: offersOf(state),
      trainings: trainingsOf(state),
      speed: bonusOf(state, "speed"),
      combo: { count: state.trainingCombo, nextPercent: nextInCombo(state.position, state.trainingLast) ? comboHundredths(state.trainingCombo + 1) : 0 },
    };
  }

  type Action<T> = (client: pg.PoolClient, state: PlayerState, now: Date) => Promise<T>;

  /** Settles what is finished, then runs `action`. A refusal undoes both. A new popularity level fills both shops at once with what it unlocks. */
  async function run<T>(accountId: number, action: Action<T>) {
    const now = deps.now();
    const done = await changeState(pool, accountId, now, async (state, client) => {
      const before = popularityLevel(state.popularity);
      await settleActivity(client, state, now);
      await settleMatches(client, state, now);
      const result = await action(client, state, now);
      if (popularityLevel(state.popularity) > before) {
        restock(state, now);
        restockSnacks(state, now);
      }
      return result;
    });
    return done && { state: done.state, now, result: done.result };
  }

  /** Answers the new progress, with what `action` has collected. */
  async function act(accountId: number, action: Action<Reward | null | void> = async () => {}) {
    const done = await run(accountId, action);
    return done && { state: done.state, progress: await show(done.state, done.result ?? null, done.now) };
  }

  /** Gives what was waiting for the player, and answers the new progress. */
  async function visit(accountId: number): Promise<Progress | null> {
    const done = await run(accountId, async (client, state, now): Promise<Given> => ({
      daily: null,
      trophies: await payTrophies(client, state, now),
    }));
    return done && show(done.state, null, done.now, done.result);
  }

  /** Spins the wheel of the day. */
  async function spinDaily(accountId: number): Promise<Progress | null> {
    const done = await run(accountId, spin);
    return done && show(done.state, null, done.now, { daily: done.result, trophies: [] });
  }

  return { show, act, visit, spinDaily };
}
