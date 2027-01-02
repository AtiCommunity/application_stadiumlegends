import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { SETTINGS } from "../game/settings.ts";
import { SKILLS, type Skill } from "../game/skills.ts";
import type { Actions } from "../progress/actions.ts";
import { cancelActivity, collectActivity, startJob, startTraining } from "../progress/activity.ts";
import { collectPhysio, seePhysio } from "../progress/physio.ts";
import { readState } from "../progress/player.ts";
import type { SessionCookie } from "../security/guard.ts";

const body = (properties: Record<string, object>) =>
  ({ body: { type: "object", additionalProperties: false, required: Object.keys(properties), properties } });

export function progressRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie, { show, act, visit, spinDaily }: Actions): void {
  const { pool } = deps;
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.get("/api/progress", options, async (request, reply) => {
    const now = deps.now();
    const state = await readState(pool, request.accountId!, now);
    return state ? show(state, null, now) : reply.code(401).send({ error: "no_session" });
  });

  /** What is over: an activity then shows its gains, a match pays by itself. */
  app.post("/api/progress/settle", options, async (request, reply) =>
    (await act(request.accountId!))?.progress ?? reply.code(401).send({ error: "no_session" }));

  // Asking twice gives once: the second answer has no reward.
  app.post("/api/progress/collect", options, async (request, reply) =>
    (await act(request.accountId!, collectActivity))?.progress ?? reply.code(401).send({ error: "no_session" }));

  app.post("/api/physio/collect", options, async (request, reply) =>
    (await act(request.accountId!, async (_client, state) => collectPhysio(state)))?.progress ?? reply.code(401).send({ error: "no_session" }));

  app.post("/api/progress/visit", options, async (request, reply) =>
    await visit(request.accountId!) ?? reply.code(401).send({ error: "no_session" }));

  app.post("/api/daily/spin", options, async (request, reply) =>
    await spinDaily(request.accountId!) ?? reply.code(401).send({ error: "no_session" }));

  app.post("/api/progress/cancel", options, async (request, reply) =>
    (await act(request.accountId!, async (client, state) => {
      // It may have ended just before: then its gains wait, and there is nothing to stop.
      if (state.activity && !state.activity.gains) await cancelActivity(client, state);
    }))?.progress ?? reply.code(401).send({ error: "no_session" }));

  app.post<{ Body: { job: string; hours: number } }>(
    "/api/jobs",
    { ...options, schema: body({ job: { type: "string", maxLength: 100 }, hours: { type: "integer", minimum: 1, maximum: SETTINGS.jobs.maxHours } }) },
    async (request, reply) =>
      (await act(request.accountId!, (client, state, now) => startJob(client, state, request.body.job, request.body.hours, now)))?.progress
        ?? reply.code(401).send({ error: "no_session" }),
  );

  app.post<{ Body: { skill: Skill } }>(
    "/api/training",
    { ...options, schema: body({ skill: { type: "string", enum: SKILLS } }) },
    async (request, reply) =>
      (await act(request.accountId!, (client, state, now) =>
        startTraining(client, state, request.body.skill, now)))?.progress
        ?? reply.code(401).send({ error: "no_session" }),
  );

  app.post("/api/physio", options, async (request, reply) =>
    (await act(request.accountId!, seePhysio))?.progress ?? reply.code(401).send({ error: "no_session" }));
}
