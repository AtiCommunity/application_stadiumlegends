/** The player's progress in the database. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { gameDay } from "../game/day.ts";
import { energyLeft } from "../game/energy.ts";
import { SKILLS, talentPoints, type Skill, type Skills } from "../game/skills.ts";
import type { Position } from "../look.ts";

export interface PlayerState {
  accountId: number;
  position: Position;
  skills: Skills;
  talentPoints: number;
  popularity: number;
  coins: number;
  stars: number;
  /** What is left today. */
  energy: number;
  jobDraw: number;
  activity: { kind: "job"; subject: string; coins: number; startedAt: Date; endsAt: Date }
    | { kind: "training"; subject: Skill; coins: number; startedAt: Date; endsAt: Date }
    | null;
}

type Row = Skills & {
  position: Position; talent_points: number; popularity: number; coins: number; stars: number;
  energy: number; energy_day: string; job_draw: number;
};

async function read(db: pg.Pool | pg.PoolClient, accountId: number, now: Date, lock: "" | "FOR UPDATE"): Promise<PlayerState | null> {
  const { rows: [row] } = await db.query<Row>(
    `SELECT position, ${SKILLS.join(", ")}, talent_points, popularity, coins, stars, energy, energy_day, job_draw
     FROM players WHERE account_id = $1 ${lock}`, [accountId]);
  if (!row) return null;
  const { rows: [activity] } = await db.query<NonNullable<PlayerState["activity"]>>(
    `SELECT kind, subject, coins, started_at AS "startedAt", ends_at AS "endsAt" FROM activities WHERE account_id = $1`, [accountId]);
  return {
    accountId,
    position: row.position,
    skills: Object.fromEntries(SKILLS.map((skill) => [skill, row[skill]])) as Skills,
    talentPoints: row.talent_points,
    popularity: row.popularity,
    coins: row.coins,
    stars: row.stars,
    energy: energyLeft({ energy: row.energy, day: row.energy_day }, gameDay(now)),
    jobDraw: row.job_draw,
    activity: activity ?? null,
  };
}

/** The player as they are now. Null when the account has just been deleted. */
export const readState = (pool: pg.Pool, accountId: number, now: Date) => read(pool, accountId, now, "");

/**
 * Lets `change` modify the state, then saves it. The player's row stays locked meanwhile:
 * simultaneous requests of the same player run one after the other. Null when the account has just been deleted.
 */
export async function changeState<T>(
  pool: pg.Pool,
  accountId: number,
  now: Date,
  change: (state: PlayerState, client: pg.PoolClient) => Promise<T>,
): Promise<{ state: PlayerState; result: T } | null> {
  return transaction(pool, async (client) => {
    const state = await read(client, accountId, now, "FOR UPDATE");
    if (!state) return null;
    const result = await change(state, client);
    state.talentPoints = talentPoints(state.skills, state.position);
    await client.query(
      `UPDATE players SET ${SKILLS.map((skill, index) => `${skill} = $${index + 10}`).join(", ")},
         position = $2, talent_points = $3, popularity = $4, coins = $5, stars = $6, energy = $7, energy_day = $8, job_draw = $9
       WHERE account_id = $1`,
      [accountId, state.position, state.talentPoints, state.popularity, state.coins, state.stars, state.energy, gameDay(now), state.jobDraw,
        ...SKILLS.map((skill) => state.skills[skill])],
    );
    return { state, result };
  });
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
