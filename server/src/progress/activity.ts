/** Odd jobs and training: started, then collected once their time is over. */
import type pg from "pg";
import type { Reward } from "../api.ts";
import { clubBonus, coachThousandths } from "../game/club.ts";
import { drawJobs, type JobOffer } from "../game/jobs.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";
import type { Skill } from "../game/skills.ts";
import { comboAfter, comboHundredths, drawTrainings, nextInCombo, trainingPrice, type TrainingOffer } from "../game/training.ts";
import { move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

const MINUTE = 60_000;

/** The same offers as long as no job starts: loading the page again does not draw others. */
export const offersOf = (state: PlayerState): JobOffer[] =>
  drawJobs(createRandom(`${state.accountId}:${state.jobDraw}`), { level: popularityLevel(state.popularity), managerBonus: clubBonus(state.levels.manager) });

/** The same ones as long as nothing starts. One of them always continues the combo. */
export const trainingsOf = (state: PlayerState, catchUp: boolean): TrainingOffer[] =>
  drawTrainings(createRandom(`training:${state.accountId}:${state.trainingDraw}`), nextInCombo(state.position, state.trainingLast))
    .map((skill) => ({ skill, price: trainingPrice(state.skills[skill], catchUp) }));

/** Gives the reward of a finished activity. Null when there is none, or not yet. */
export async function collect(client: pg.PoolClient, state: PlayerState, now: Date): Promise<Reward | null> {
  const { activity } = state;
  if (!activity || activity.endsAt > now) return null;
  await client.query("DELETE FROM activities WHERE account_id = $1", [state.accountId]);
  state.activity = null;
  if (activity.kind === "training") {
    const extra = state.trainingExtra + coachThousandths(state.levels.coach) + 10 * comboHundredths(state.trainingCombo);
    const points = 1 + Math.floor(extra / 1000);
    state.trainingExtra = extra % 1000;
    state.skills[activity.subject] += points;
    return { kind: "training", skill: activity.subject, points };
  }
  await move(client, state, { currency: "coins", amount: activity.coins, reason: "job" }, now);
  return { kind: "job", job: activity.subject, coins: activity.coins };
}

async function start(client: pg.PoolClient, state: PlayerState, activity: NonNullable<PlayerState["activity"]>, energy: number): Promise<void> {
  if (state.activity) throw new Refusal("busy");
  if (state.energy < energy) throw new Refusal("no_energy");
  state.energy -= energy;
  state.activity = activity;
  await client.query("INSERT INTO activities (account_id, kind, subject, coins, started_at, ends_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [state.accountId, activity.kind, activity.subject, activity.coins, activity.startedAt, activity.endsAt]);
}

const after = (now: Date, minutes: number) => ({ startedAt: now, endsAt: new Date(now.getTime() + minutes * MINUTE) });

/** Working takes time but no energy: it is what a tired player can still do. */
export async function startJob(client: pg.PoolClient, state: PlayerState, job: string, hours: number, now: Date): Promise<void> {
  if (state.activity) throw new Refusal("busy");
  const offer = offersOf(state).find((candidate) => candidate.job === job);
  if (!offer) throw new Refusal("offer_gone");
  await start(client, state, { kind: "job", subject: job, coins: offer.coinsPerHour * hours, ...after(now, hours * 60) }, 0);
  state.jobDraw++;
  state.trainingLast = null;
  state.trainingCombo = 0;
}

export async function startTraining(client: pg.PoolClient, state: PlayerState, skill: Skill, catchUp: boolean, now: Date): Promise<void> {
  if (state.activity) throw new Refusal("busy");
  const offer = trainingsOf(state, catchUp).find((candidate) => candidate.skill === skill);
  if (!offer) throw new Refusal("offer_gone");
  const { minutes, energy } = SETTINGS.training;
  await start(client, state, { kind: "training", subject: skill, coins: 0, ...after(now, minutes) }, energy);
  if (state.coins < offer.price) throw new Refusal("no_coins");
  await move(client, state, { currency: "coins", amount: -offer.price, reason: "training" }, now);
  state.trainingDraw++;
  state.trainingCombo = comboAfter(state.position, { last: state.trainingLast, count: state.trainingCombo }, skill);
  state.trainingLast = skill;
}
