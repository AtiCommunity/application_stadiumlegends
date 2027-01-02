import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { readProfile } from "../players/profile.ts";
import { readPlayerMatches } from "../players/matches.ts";
import type { SessionCookie } from "../security/guard.ts";

export function profileRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };
  app.get<{ Params: { nickname: string } }>("/api/players/:nickname", options, async ({ params }, reply) =>
    await readProfile(pool, params.nickname, now()) ?? reply.code(404).send({ error: "not_found" }));
  app.get<{ Params: { nickname: string } }>("/api/players/:nickname/matches", options, async ({ params }) =>
    ({ matches: await readPlayerMatches(pool, params.nickname, now()) }));
}
