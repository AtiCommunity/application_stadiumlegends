/** Odd jobs and training: started, then collected once their time is over. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { Gains } from "../api.ts";
import { clubBonus } from "../game/club.ts";
import { gameDay } from "../game/day.ts";
import { drawJobs, type JobOffer } from "../game/jobs.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";
import { findAtWork } from "../game/shop.ts";
import type { Skill } from "../game/skills.ts";
import { comboAfter, comboHundredths, drawSession, drawStar, drawTrainings, nextInCombo, trainingEnergy, trainingThousandths, wholePoints, type TrainingOffer } from "../game/training.ts";
import { belongings, bonusOf, move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

const MINUTE = 60_000;

/** The same offers as long as no job starts: loading the page again does not draw others. The right drink raises their pay. */
export const offersOf = (state: PlayerState): JobOffer[] =>
  drawJobs(createRandom(`${state.accountId}:${state.jobDraw}`), { level: popularityLevel(state.popularity), managerBonus: clubBonus("manager", state.levels.manager) })
    .map(({ job, coinsPerHour }) => ({ job, coinsPerHour: Math.round(coinsPerHour * (1 + bonusOf(state, "pay"))) }));

/** The same ones as long as nothing starts. One of them always continues the combo. The star follows the trainings finished today, not those that start. */
export function trainingsOf(state: PlayerState): TrainingOffer[] {
  const random = createRandom(`training:${state.accountId}:${state.trainingDraw}`);
  const star = drawStar(createRandom(`star:${state.accountId}:${state.today}:${state.trainingsToday}`));
  return drawTrainings(random, state.position, nextInCombo(state.position, state.trainingLast)).map((skill, index) => {
    const { minutes, coins } = drawSession(random, popularityLevel(state.popularity));
    return { skill, minutes, energy: trainingEnergy(skill, minutes, clubBonus("coach", state.levels.coach)), coins, level: state.skills[skill], points: wholePoints(state.skillParts[skill] ?? 0, pointsOf(state, skill, minutes, 0)).points, stars: index === star ? 1 : 0 };
  });
}

/** The skill with what is left over from the former trainings, which nobody sees. */
const levelOf = (state: PlayerState, skill: Skill): number => state.skills[skill] + (state.skillParts[skill] ?? 0) / 1000;

/** In thousandths. What the coach saves does not count: it gives as much for less energy. */
const pointsOf = (state: PlayerState, skill: Skill, minutes: number, comboPercent: number): number =>
  trainingThousandths(levelOf(state, skill), trainingEnergy(skill, minutes), comboPercent / 100);

/**
 * Fixes what an activity gives, once it is over: whatever the player does before collecting it changes nothing.
 * The day it ended is the one that counts for the star.
 */
export async function settleActivity(client: pg.PoolClient, state: PlayerState, now: Date): Promise<void> {
  const { activity } = state;
  if (!activity || activity.gains || activity.endsAt > now) return;
  activity.gains = activity.kind === "training" ? trained(state, activity, now) : worked(state, activity);
  await client.query("UPDATE activities SET gains = $2 WHERE account_id = $1", [state.accountId, activity.gains]);
}

type Under<K> = NonNullable<PlayerState["activity"]> & { kind: K };

function trained(state: PlayerState, { subject: skill, coins, points, stars: offered, endsAt }: Under<"training">, now: Date): Gains {
  const { trainings, stars } = SETTINGS.training.star;
  const day = gameDay(endsAt);
  const count = (state.saved.day === day ? state.saved.trainings : 0) + 1;
  if (day === gameDay(now)) state.trainingsToday = count;
  return { kind: "training", skill, points: wholePoints(state.skillParts[skill] ?? 0, points).points, coins, stars: offered + (count === trainings ? stars : 0) };
}

function worked(state: PlayerState, { subject: job, coins, popularity }: Under<"job">): Gains {
  const item = findAtWork(createRandom(randomUUID()), {
    level: popularityLevel(state.popularity + popularity),
    hours: popularity / SETTINGS.jobs.popularityPerHour,
    without: [...belongings(state), ...state.shop.items.filter((sold) => sold !== null)],
  });
  return { kind: "job", job, coins, popularity, item };
}

/** Gives what a finished activity left, once. Null when nothing waits. */
export async function collectActivity(client: pg.PoolClient, state: PlayerState, now: Date): Promise<Gains | null> {
  const { activity } = state;
  if (!activity?.gains) return null;
  const { gains } = activity;
  await client.query("DELETE FROM activities WHERE account_id = $1", [state.accountId]);
  state.activity = null;
  if (gains.coins > 0) await move(client, state, { currency: "coins", amount: gains.coins, reason: gains.kind }, now);
  if (gains.kind === "training") {
    // Nothing else changes what is left over: these are the points that were told.
    const { points, left } = wholePoints(state.skillParts[gains.skill] ?? 0, activity.points);
    state.skills[gains.skill] += points;
    state.skillParts[gains.skill] = left;
    if (gains.stars > 0) await move(client, state, { currency: "stars", amount: gains.stars, reason: "training" }, now);
    return gains;
  }
  state.popularity += gains.popularity;
  if (gains.item !== null) {
    state.owned.push({ item: gains.item, worn: false });
    await client.query("INSERT INTO owned_items (account_id, item, bought_at) VALUES ($1, $2, $3)", [state.accountId, gains.item, now]);
  }
  return gains;
}

/** One thing at a time, and nothing new before the gains of the last one are collected. */
function checkFree({ activity, physioWaiting }: PlayerState): void {
  if (activity && !activity.gains) throw new Refusal("busy");
  if (activity || physioWaiting > 0) throw new Refusal("uncollected");
}

async function start(client: pg.PoolClient, state: PlayerState, activity: NonNullable<PlayerState["activity"]>, energy: number): Promise<void> {
  if (state.energy < energy) throw new Refusal("no_energy");
  state.energy -= energy;
  state.activity = activity;
  await client.query("INSERT INTO activities (account_id, kind, subject, coins, points, stars, popularity, started_at, ends_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [state.accountId, activity.kind, activity.subject, activity.coins, activity.points, activity.stars, activity.popularity, activity.startedAt, activity.endsAt]);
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
  ({ startedAt: now, endsAt: new Date(now.getTime() + Math.round(minutes * (1 - bonusOf(state, "speed")) * MINUTE)), gains: null });

/** Working takes time but no energy: it is what a tired player can still do. */
export async function startJob(client: pg.PoolClient, state: PlayerState, job: string, hours: number, now: Date): Promise<void> {
  checkFree(state);
  const offer = offersOf(state).find((candidate) => candidate.job === job);
  if (!offer) throw new Refusal("offer_gone");
  await start(client, state, { kind: "job", subject: job, coins: offer.coinsPerHour * hours, points: 0, stars: 0, popularity: SETTINGS.jobs.popularityPerHour * hours, ...after(state, now, hours * 60) }, 0);
  state.jobDraw++;
  state.trainingLast = null;
  state.trainingCombo = 0;
}

export async function startTraining(client: pg.PoolClient, state: PlayerState, skill: Skill, now: Date): Promise<void> {
  checkFree(state);
  const offer = trainingsOf(state).find((candidate) => candidate.skill === skill);
  if (!offer) throw new Refusal("offer_gone");
  const combo = comboAfter(state.position, { last: state.trainingLast, count: state.trainingCombo }, skill);
  const points = pointsOf(state, skill, offer.minutes, comboHundredths(combo));
  await start(client, state, { kind: "training", subject: skill, coins: offer.coins, points, stars: offer.stars, popularity: 0, ...after(state, now, offer.minutes) }, offer.energy);
  state.trainingDraw++;
  state.trainingCombo = combo;
  state.trainingLast = skill;
}
