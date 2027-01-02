/** The player's progress in the database. */
import type pg from "pg";
import type { Gains } from "../api.ts";
import type { Drink } from "../content/foods.ts";
import { transaction } from "../db/pool.ts";
import type { Levels } from "../game/club.ts";
import { gameDay } from "../game/day.ts";
import { energyNow } from "../game/energy.ts";
import { drawSnacks, drinkBonus, foodOf } from "../game/food.ts";
import { grownAt, itemOf, outfitOf, totalSkills } from "../game/gear.ts";
import { popularityLevel } from "../game/popularity.ts";
import { createRandom } from "../game/random.ts";
import { drawShop, renewalAfter } from "../game/shop.ts";
import { SKILLS, talentPoints, type Skill, type Skills } from "../game/skills.ts";
import type { Position } from "../look.ts";
import { oldestKept } from "../matches/clean.ts";

interface Times {
  coins: number;
  /** Of a skill, in thousandths. */
  points: number;
  /** The star that its offer carried. */
  stars: number;
  popularity: number;
  startedAt: Date;
  endsAt: Date;
  /** Fixed once it is over, until the player collects them. */
  gains: Gains | null;
}

/** The drink under way of each kind. */
export type Drinks = Partial<Record<Drink["kind"], { id: string; until: Date }>>;

export interface PlayerState {
  accountId: number;
  position: Position;
  skills: Skills;
  /** The part of the next point already earned, in thousandths. */
  skillParts: Partial<Skills>;
  talentPoints: number;
  popularity: number;
  coins: number;
  stars: number;
  /** Right now, with its fraction. */
  energy: number;
  /** Today. */
  physioVisits: number;
  /** The energy of the last visit, until the player collects it. */
  physioWaiting: number;
  /** The day of the game now. */
  today: string;
  /** Trainings finished today. */
  trainingsToday: number;
  /** The last day something was saved, and the trainings finished on that day. */
  saved: { day: string; trainings: number };
  jobDraw: number;
  trainingDraw: number;
  /** The last skill trained since the last job. */
  trainingLast: Skill | null;
  /** The links of the combo that it ends. */
  trainingCombo: number;
  /** The upgrades of the club. */
  levels: Levels;
  activity: ({ kind: "job"; subject: string } | { kind: "training"; subject: Skill }) & Times | null;
  /** The wardrobe, oldest first. */
  owned: { item: string; worn: boolean }[];
  /** What is offered, until it changes. Null: sold to the player. */
  shop: { items: (string | null)[]; until: Date };
  /** The same for the snack bar. */
  snacks: { items: (string | null)[]; until: Date };
  /** The last day on which each of them was renewed for free. */
  freeRenewals: { gear?: string; snacks?: string };
  drinks: Drinks;
  /** The points bought so far in each skill. */
  eaten: Partial<Skills>;
  /** The last day whose gift was given, and how many days in a row it made. */
  visit: { day: string; streak: number };
  /** The latest one. `settled` once its reward is credited. */
  match: { id: number; endsAt: Date; settled: boolean } | null;
}

type Row = Skills & {
  position: Position; talent_points: number; popularity: number; coins: number; stars: number;
  energy: number; energy_at: Date; energy_day: string; physio_visits: number; physio_waiting: number; trainings_today: number; job_draw: number; training_draw: number; training_last: Skill | null; training_combo: number; skill_parts: Partial<Skills>;
  shop_until: Date; shop_items: (string | null)[]; snacks_until: Date; snacks: (string | null)[]; drinks: Partial<Record<string, { id: string; until: string }>>; eaten: Partial<Skills>; visit_day: string; visit_streak: number; free_renewals: PlayerState["freeRenewals"];
};

async function read(db: pg.Pool | pg.PoolClient, accountId: number, now: Date, lock: "" | "FOR UPDATE"): Promise<PlayerState | null> {
  const { rows: [row] } = await db.query<Row>(
    `SELECT position, ${SKILLS.join(", ")}, talent_points, popularity, coins, stars, energy, energy_at, energy_day, physio_visits, physio_waiting, trainings_today, job_draw, training_draw, training_last, training_combo, skill_parts,
       shop_until, shop_items, snacks_until, snacks, drinks, eaten, visit_day, visit_streak, free_renewals
     FROM players WHERE account_id = $1 ${lock}`, [accountId]);
  if (!row) return null;
  const { rows: [activity] } = await db.query<NonNullable<PlayerState["activity"]>>(
    `SELECT kind, subject, coins, points, stars, popularity, started_at AS "startedAt", ends_at AS "endsAt", gains FROM activities WHERE account_id = $1`, [accountId]);
  const { rows: wardrobe } = await db.query<PlayerState["owned"][number]>(
    "SELECT item, worn FROM owned_items WHERE account_id = $1 ORDER BY bought_at, item", [accountId]);
  const { rows: [levels] } = await db.query<Levels>(
    "SELECT stadium, coach, manager FROM clubs c JOIN club_members m ON m.club_id = c.id WHERE account_id = $1", [accountId]);
  const { rows: [match] } = await db.query<NonNullable<PlayerState["match"]>>(
    `SELECT m.id, ends_at AS "endsAt", settled_at IS NOT NULL AS settled FROM match_players p JOIN matches m ON m.id = p.match_id
     WHERE p.account_id = $1 AND kick_off <= $2 AND kick_off >= $3 ORDER BY kick_off DESC, m.id DESC LIMIT 1`, [accountId, now, oldestKept(now)]);
  const owned = wardrobe.filter(({ item }) => itemOf(item) !== null);
  const today = gameDay(now);
  const level = popularityLevel(row.popularity);
  const found = itemIn(activity?.gains);
  const newShop = () => {
    const until = renewalAfter(row.shop_until, now);
    return { items: drawShop(createRandom(`${accountId}:${until.toISOString()}`), { level, owned: [...owned.map(({ item }) => item), ...found] }), until };
  };
  const newSnacks = () => {
    const until = renewalAfter(row.snacks_until, now);
    return { items: drawSnacks(createRandom(`snacks:${accountId}:${until.toISOString()}`), { level }), until };
  };
  return {
    accountId,
    position: row.position,
    skills: Object.fromEntries(SKILLS.map((skill) => [skill, row[skill]])) as Skills,
    skillParts: row.skill_parts,
    talentPoints: row.talent_points,
    popularity: row.popularity,
    coins: row.coins,
    stars: row.stars,
    energy: energyNow({ energy: row.energy, at: row.energy_at }, activity?.endsAt ?? null, now),
    physioVisits: row.energy_day === today ? row.physio_visits : 0,
    physioWaiting: row.physio_waiting,
    today,
    trainingsToday: row.energy_day === today ? row.trainings_today : 0,
    saved: { day: row.energy_day, trainings: row.trainings_today },
    jobDraw: row.job_draw,
    trainingDraw: row.training_draw,
    trainingLast: row.training_last,
    trainingCombo: row.training_combo,
    // Without a club, nothing helps.
    levels: levels ?? { stadium: 0, coach: 0, manager: 0 },
    activity: activity ?? null,
    owned,
    // Drawn once the time of the former ones is over, then kept: see changeState.
    shop: row.shop_until > now ? { items: row.shop_items.filter((item) => item === null || itemOf(item) !== null).map((item) => (owned.some((own) => own.item === item) ? null : item)), until: row.shop_until } : newShop(),
    snacks: row.snacks_until > now ? { items: row.snacks.filter((id) => id === null || foodOf(id) !== null), until: row.snacks_until } : newSnacks(),
    freeRenewals: row.free_renewals,
    drinks: Object.fromEntries(Object.entries(row.drinks)
      .map(([kind, drink]) => [kind, { id: drink!.id, until: new Date(drink!.until) }] as const)
      .filter(([kind, { id, until }]) => foodOf(id)?.kind === kind && until > now)),
    eaten: row.eaten,
    visit: { day: row.visit_day, streak: row.visit_streak },
    match: match ?? null,
  };
}

const itemIn = (gains: Gains | null | undefined): string[] => (gains?.kind === "job" && gains.item !== null ? [gains.item] : []);

/** What the player has, with what waits to be collected: neither the shop nor chance may bring it a second time. */
export const belongings = ({ owned, activity }: PlayerState): string[] => [...owned.map(({ item }) => item), ...itemIn(activity?.gains)];

/** What the drink of this kind adds, 0 without one. */
export function bonusOf({ drinks }: PlayerState, kind: Drink["kind"]): number {
  const food = drinks[kind] && foodOf(drinks[kind].id);
  return food && food.kind !== "dish" ? drinkBonus(food) : 0;
}

/** The gear worn. */
export const outfitIn = ({ owned, popularity }: PlayerState) =>
  outfitOf(owned.filter(({ worn }) => worn).map(({ item }) => grownAt(item, popularityLevel(popularity))));

/** The player as they are now. Null when the account has just been deleted. */
export const readState = (pool: pg.Pool, accountId: number, now: Date) => read(pool, accountId, now, "");

/**
 * Lets `change` modify the state, then saves it. The player's row stays locked meanwhile:
 * simultaneous requests of the same player run one after the other. Null when the account has just been deleted.
 */
export const changeState = <T>(pool: pg.Pool, accountId: number, now: Date, change: Change<T>) =>
  transaction(pool, (client) => changeStateIn(client, accountId, now, change));

type Change<T> = (state: PlayerState, client: pg.PoolClient) => Promise<T>;

/** The same inside a larger transaction. */
export async function changeStateIn<T>(client: pg.PoolClient, accountId: number, now: Date, change: Change<T>): Promise<{ state: PlayerState; result: T } | null> {
  const state = await read(client, accountId, now, "FOR UPDATE");
  if (!state) return null;
  const result = await change(state, client);
  state.talentPoints = talentPoints(totalSkills(state.skills, outfitIn(state), state.position), state.position);
  await client.query(
    `UPDATE players SET ${SKILLS.map((skill, index) => `${skill} = $${index + 26}`).join(", ")},
       position = $2, talent_points = $3, popularity = $4, coins = $5, stars = $6, energy = $7, energy_at = $20, energy_day = $8, job_draw = $9,
       shop_until = $21, snacks = $22, snacks_until = $23, shop_items = $10, drinks = $11, eaten = $12, skill_parts = $13, visit_day = $14, visit_streak = $15, physio_visits = $16, training_draw = $17, training_combo = $18, training_last = $19, trainings_today = $24, physio_waiting = $25
     WHERE account_id = $1`,
    [accountId, state.position, state.talentPoints, state.popularity, state.coins, state.stars, state.energy, gameDay(now), state.jobDraw,
      state.shop.items, state.drinks, state.eaten, state.skillParts, state.visit.day, state.visit.streak,
      state.physioVisits, state.trainingDraw, state.trainingCombo, state.trainingLast, now, state.shop.until, state.snacks.items, state.snacks.until, state.trainingsToday, state.physioWaiting,
      ...SKILLS.map((skill) => state.skills[skill])],
  );
  return { state, result };
}

/** The only way to change coins and stars: the ledger always adds up to the balance. */
export async function move(
  client: pg.PoolClient,
  state: PlayerState,
  { currency, amount, reason }: { currency: "coins" | "stars"; amount: number; reason: string },
  now: Date,
): Promise<void> {
  state[currency] += amount;
  await client.query("INSERT INTO ledger (account_id, currency, amount, reason, created_at) VALUES ($1, $2, $3, $4, $5)",
    [state.accountId, currency, amount, reason, now]);
}
