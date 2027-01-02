import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { readCharacter } from "../players/character.ts";
import { readProfile } from "../players/profile.ts";
import { readPlayerMatches } from "../players/matches.ts";
import type { SessionCookie } from "../security/guard.ts";

export function profileRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };
  app.get<{ Params: { nickname: string } }>("/api/players/:nickname", options, async ({ params }, reply) =>
    await readProfile(pool, params.nickname, now()) ?? reply.code(404).send({ error: "not_found" }));
  app.get<{ Params: { nickname: string } }>("/api/players/:nickname/matches", options, async ({ params }) =>
    ({ matches: await readPlayerMatches(pool, params.nickname, now()) }));
  app.get<{ Params: { club: string; place: string } }>(
    "/api/characters/:club/:place",
    { ...options, schema: { params: { type: "object", properties: { club: { type: "string", pattern: "^[1-9]\\d{0,14}$" }, place: { type: "string", pattern: "^(\\d|10)$" } } } } },
    async ({ params }, reply) => await readCharacter(pool, Number(params.club), Number(params.place), now()) ?? reply.code(404).send({ error: "not_found" }));
}
