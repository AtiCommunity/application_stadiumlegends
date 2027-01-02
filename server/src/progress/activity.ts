/** Odd jobs and training: started, then collected once their time is over. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { Reward } from "../api.ts";
import { clubBonus } from "../game/club.ts";
import { drawJobs, type JobOffer } from "../game/jobs.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";
import { findAtWork } from "../game/shop.ts";
import type { Skill } from "../game/skills.ts";
import { comboAfter, comboHundredths, drawSession, drawTrainings, nextInCombo, trainingEnergy, trainingThousandths, wholePoints, type TrainingOffer } from "../game/training.ts";
import { bonusOf, move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

const MINUTE = 60_000;

/** The same offers as long as no job starts: loading the page again does not draw others. The right drink raises their pay. */
export const offersOf = (state: PlayerState): JobOffer[] =>
  drawJobs(createRandom(`${state.accountId}:${state.jobDraw}`), { level: popularityLevel(state.popularity), managerBonus: clubBonus("manager", state.levels.manager) })
    .map(({ job, coinsPerHour }) => ({ job, coinsPerHour: Math.round(coinsPerHour * (1 + bonusOf(state, "pay"))) }));

/** The same ones as long as nothing starts. One of them always continues the combo. */
export function trainingsOf(state: PlayerState): TrainingOffer[] {
  const random = createRandom(`training:${state.accountId}:${state.trainingDraw}`);
  return drawTrainings(random, state.position, nextInCombo(state.position, state.trainingLast)).map((skill) => {
    const { minutes, coins } = drawSession(random);
    return { skill, minutes, energy: trainingEnergy(skill, minutes, clubBonus("coach", state.levels.coach)), coins, level: state.skills[skill], points: wholePoints(state.skillParts[skill] ?? 0, pointsOf(state, skill, minutes, 0)).points };
  });
}

/** The skill with what is left over from the former trainings, which nobody sees. */
const levelOf = (state: PlayerState, skill: Skill): number => state.skills[skill] + (state.skillParts[skill] ?? 0) / 1000;

/** In thousandths. What the coach saves does not count: it gives as much for less energy. */
const pointsOf = (state: PlayerState, skill: Skill, minutes: number, comboPercent: number): number =>
  trainingThousandths(levelOf(state, skill), trainingEnergy(skill, minutes), comboPercent / 100);

/** Gives the reward of a finished activity. Null when there is none, or not yet. */
export async function collect(client: pg.PoolClient, state: PlayerState, now: Date): Promise<Reward | null> {
  const { activity } = state;
  if (!activity || activity.endsAt > now) return null;
  await client.query("DELETE FROM activities WHERE account_id = $1", [state.accountId]);
  state.activity = null;
  if (activity.kind === "training") {
    const { subject: skill, coins } = activity;
    const { points, left } = wholePoints(state.skillParts[skill] ?? 0, activity.points);
    state.skills[skill] += points;
    state.skillParts[skill] = left;
    if (coins > 0) await move(client, state, { currency: "coins", amount: coins, reason: "training" }, now);
    const { trainings, stars } = SETTINGS.training.star;
    state.trainingsToday++;
    const earned = state.trainingsToday === trainings ? stars : 0;
    if (earned > 0) await move(client, state, { currency: "stars", amount: earned, reason: "training" }, now);
    return { kind: "training", skill, points, coins, stars: earned };
  }
  await move(client, state, { currency: "coins", amount: activity.coins, reason: "job" }, now);
  state.popularity += activity.popularity;
  const item = findAtWork(createRandom(randomUUID()), {
    level: popularityLevel(state.popularity),
    hours: activity.popularity / SETTINGS.jobs.popularityPerHour,
    without: [...state.owned.map((own) => own.item), ...state.shop.items.filter((sold) => sold !== null)],
  });
  if (item !== null) {
    state.owned.push({ item, worn: false });
    await client.query("INSERT INTO owned_items (account_id, item, bought_at) VALUES ($1, $2, $3)", [state.accountId, item, now]);
  }
  return { kind: "job", job: activity.subject, coins: activity.coins, popularity: activity.popularity, item };
}

async function start(client: pg.PoolClient, state: PlayerState, activity: NonNullable<PlayerState["activity"]>, energy: number): Promise<void> {
  if (state.activity) throw new Refusal("busy");
  if (state.energy < energy) throw new Refusal("no_energy");
  state.energy -= energy;
  state.activity = activity;
  await client.query("INSERT INTO activities (account_id, kind, subject, coins, points, popularity, started_at, ends_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
    [state.accountId, activity.kind, activity.subject, activity.coins, activity.points, activity.popularity, activity.startedAt, activity.endsAt]);
}

/** Stops what is under way: it gives nothing, and the energy of a training is not given back. */
export async function cancelActivity(client: pg.PoolClient, state: PlayerState): Promise<void> {
  await client.query("DELETE FROM activities WHERE account_id = $1", [state.accountId]);
  state.activity = null;
  state.trainingLast = null;
  state.trainingCombo = 0;
}

/** The right drink makes the same work last less. */
const after = (state: PlayerState, now: Date, minutes: number) =>
  ({ startedAt: now, endsAt: new Date(now.getTime() + Math.round(minutes * (1 - bonusOf(state, "speed")) * MINUTE)) });

/** Working takes time but no energy: it is what a tired player can still do. */
export async function startJob(client: pg.PoolClient, state: PlayerState, job: string, hours: number, now: Date): Promise<void> {
  if (state.activity) throw new Refusal("busy");
  const offer = offersOf(state).find((candidate) => candidate.job === job);
  if (!offer) throw new Refusal("offer_gone");
  await start(client, state, { kind: "job", subject: job, coins: offer.coinsPerHour * hours, points: 0, popularity: SETTINGS.jobs.popularityPerHour * hours, ...after(state, now, hours * 60) }, 0);
  state.jobDraw++;
  state.trainingLast = null;
  state.trainingCombo = 0;
}

export async function startTraining(client: pg.PoolClient, state: PlayerState, skill: Skill, now: Date): Promise<void> {
  if (state.activity) throw new Refusal("busy");
  const offer = trainingsOf(state).find((candidate) => candidate.skill === skill);
  if (!offer) throw new Refusal("offer_gone");
  const combo = comboAfter(state.position, { last: state.trainingLast, count: state.trainingCombo }, skill);
  const points = pointsOf(state, skill, offer.minutes, comboHundredths(combo));
  await start(client, state, { kind: "training", subject: skill, coins: offer.coins, points, popularity: 0, ...after(state, now, offer.minutes) }, offer.energy);
  state.trainingDraw++;
  state.trainingCombo = combo;
  state.trainingLast = skill;
}
