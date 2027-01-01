import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { readProfile } from "../players/profile.ts";
import type { SessionCookie } from "../security/guard.ts";

export function profileRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  app.get<{ Params: { nickname: string } }>(
    "/api/players/:nickname", { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } },
    async ({ params }, reply) => await readProfile(pool, params.nickname, now()) ?? reply.code(404).send({ error: "not_found" }));
}
