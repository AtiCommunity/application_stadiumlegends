import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { readMatch } from "../matches/read.ts";
import type { SessionCookie } from "../security/guard.ts";

export function matchRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.get("/api/matches/latest", options, async (request, reply) =>
    // Fastify answers an empty body for null, which is not JSON.
    await readMatch(deps.pool, request.accountId!, "latest", deps.now()) ?? reply.type("application/json").send("null"));

  app.get<{ Params: { id: string } }>("/api/matches/:id", options, async (request, reply) => {
    const { id } = request.params;
    const match = /^[1-9]\d{0,14}$/.test(id) ? await readMatch(deps.pool, request.accountId!, Number(id), deps.now()) : null;
    return match ?? reply.code(404).send({ error: "not_found" });
  });
}
