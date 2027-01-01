import type { FastifyInstance } from "fastify";
import type pg from "pg";
import type { Progress, Reward } from "../api.ts";
import type { Deps } from "../app.ts";
import { nextDayAt } from "../game/day.ts";
import { popularityLevel } from "../game/popularity.ts";
import { SETTINGS } from "../game/settings.ts";
import { SKILLS, talent, type Skill, type Skills } from "../game/skills.ts";
import { trainingPrice } from "../game/training.ts";
import { collect, offersOf, startJob, startTraining } from "../progress/activity.ts";
import { createMedian } from "../progress/median.ts";
import { changeState, readState, type PlayerState } from "../progress/player.ts";
import type { SessionCookie } from "../security/guard.ts";

const body = (properties: Record<string, object>) =>
  ({ body: { type: "object", additionalProperties: false, required: Object.keys(properties), properties } });

export function progressRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie): void {
  const { pool } = deps;
  const medianAt = createMedian(pool);
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  const isBehind = (state: PlayerState, median: number | null) => median !== null && state.talentPoints < median;

  async function show(state: PlayerState, reward: Reward | null, now: Date): Promise<Progress> {
    const behind = isBehind(state, await medianAt(now));
    const level = popularityLevel(state.popularity);
    const { activity } = state;
    const times = activity && { startedAt: activity.startedAt.toISOString(), endsAt: activity.endsAt.toISOString() };
    return {
      now: now.toISOString(),
      nextDayAt: nextDayAt(now).toISOString(),
      coins: state.coins,
      stars: state.stars,
      energy: state.energy,
      skills: state.skills,
      talent: talent(state.talentPoints),
      popularity: { level, points: state.popularity, next: SETTINGS.popularity[level] ?? null },
      activity: activity && times && (activity.kind === "job"
        ? { kind: "job", job: activity.subject, coins: activity.coins, ...times }
        : { kind: "training", skill: activity.subject, ...times }),
      reward,
      jobs: offersOf(state),
      prices: Object.fromEntries(SKILLS.map((skill) => [skill, trainingPrice(state.skills[skill], behind)])) as Skills,
    };
  }

  /** Collects what is finished, runs `action`, and answers the new progress. A refusal undoes both. */
  async function act(accountId: number, action?: (client: pg.PoolClient, state: PlayerState, now: Date, median: number | null) => Promise<void>) {
    const now = deps.now();
    // Read before the transaction: asking for a second connection inside it could wait for ever.
    const median = await medianAt(now);
    const done = await changeState(pool, accountId, now, async (state, client) => {
      const reward = await collect(client, state, now);
      await action?.(client, state, now, median);
      return reward;
    });
    return done && show(done.state, done.result, now);
  }

  app.get("/api/progress", options, async (request, reply) => {
    const now = deps.now();
    const state = await readState(pool, request.accountId!, now);
    return state ? show(state, null, now) : reply.code(401).send({ error: "no_session" });
  });

  app.post("/api/progress/collect", options, async (request, reply) =>
    await act(request.accountId!) ?? reply.code(401).send({ error: "no_session" }));

  app.post<{ Body: { job: string } }>(
    "/api/jobs",
    { ...options, schema: body({ job: { type: "string", maxLength: 100 } }) },
    async (request, reply) =>
      await act(request.accountId!, (client, state, now) => startJob(client, state, request.body.job, now))
        ?? reply.code(401).send({ error: "no_session" }),
  );

  app.post<{ Body: { skill: Skill } }>(
    "/api/training",
    { ...options, schema: body({ skill: { type: "string", enum: SKILLS } }) },
    async (request, reply) =>
      await act(request.accountId!, (client, state, now, median) =>
        startTraining(client, state, request.body.skill, isBehind(state, median), now))
        ?? reply.code(401).send({ error: "no_session" }),
  );
}
