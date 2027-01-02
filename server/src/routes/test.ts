import type { FastifyInstance } from "fastify";
import type { TestGain, TestShortcut } from "../api.ts";
import type { Deps } from "../app.ts";
import { changeState } from "../progress/player.ts";
import type { SessionCookie } from "../security/guard.ts";
import { GAINS, MOST_AT_ONCE, resetWorld, SHORTCUTS, type Mailbox } from "../test-mode.ts";

/** Registered in test mode only. */
export function testRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie, mailbox: Mailbox | null): void {
  // Also without a player, for a forgotten password. Whoever reaches the instance can open it: it is private.
  app.get("/api/test/mail", async (_request, reply) => {
    const link = mailbox?.latestLink() ?? null;
    return link === null ? reply.code(404).send({ error: "no_mail" }) : { link };
  });

  const body = {
    type: "object", additionalProperties: false, required: ["action"],
    properties: { action: { type: "string", enum: [...Object.keys(SHORTCUTS), "world"] } },
  };
  app.post<{ Body: { action: TestShortcut } }>("/api/test", { schema: { body }, preHandler: session.require }, async (request, reply) => {
    const at = now();
    const { action } = request.body;
    if (action === "world") {
      await resetWorld(pool, at);
      return reply.code(204).send();
    }
    const done = await changeState(pool, request.accountId!, at, (state, client) => SHORTCUTS[action](client, state, at));
    return done ? reply.code(204).send() : reply.code(401).send({ error: "no_session" });
  });

  const gain = {
    type: "object", additionalProperties: false, required: ["gain", "amount"],
    properties: { gain: { type: "string", enum: Object.keys(GAINS) }, amount: { type: "integer", minimum: 1, maximum: MOST_AT_ONCE } },
  };
  app.post<{ Body: { gain: TestGain; amount: number } }>("/api/test/gain", { schema: { body: gain }, preHandler: session.require }, async (request, reply) => {
    const at = now();
    const { gain, amount } = request.body;
    const done = await changeState(pool, request.accountId!, at, (state, client) => GAINS[gain](client, state, amount, at));
    return done ? reply.code(204).send() : reply.code(401).send({ error: "no_session" });
  });
}
