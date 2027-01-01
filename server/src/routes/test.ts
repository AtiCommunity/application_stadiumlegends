import type { FastifyInstance } from "fastify";
import type { TestShortcut } from "../api.ts";
import type { Deps } from "../app.ts";
import { changeState } from "../progress/player.ts";
import type { SessionCookie } from "../security/guard.ts";
import { SHORTCUTS } from "../test-mode.ts";

/** Registered in test mode only. */
export function testRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const body = {
    type: "object", additionalProperties: false, required: ["action"],
    properties: { action: { type: "string", enum: Object.keys(SHORTCUTS) } },
  };
  app.post<{ Body: { action: TestShortcut } }>("/api/test", { schema: { body }, preHandler: session.require }, async (request, reply) => {
    const at = now();
    const done = await changeState(pool, request.accountId!, at, (state, client) => SHORTCUTS[request.body.action](client, state, at));
    return done ? reply.code(204).send() : reply.code(401).send({ error: "no_session" });
  });
}
