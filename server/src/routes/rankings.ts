import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { rankClubs, readLeague } from "../leagues/read.ts";
import { rankPlayers, type Scope } from "../rankings/read.ts";
import type { SessionCookie } from "../security/guard.ts";

const whole = { type: "string", pattern: "^[1-9]\\d{0,5}$" };

const pageOf = (from: string | undefined) => (from === undefined ? null : Number(from));

export function rankingRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.get<{ Params: { level: string; division: string } }>(
    "/api/leagues/:level/:division", { ...options, schema: { params: { type: "object", properties: { level: whole, division: whole } } } },
    async ({ params: { level, division } }, reply) => await readLeague(pool, Number(level), Number(division), now()) ?? reply.code(404).send({ error: "not_found" }));

  app.get<{ Querystring: { from?: string } }>(
    "/api/rankings/clubs", { ...options, schema: { querystring: { type: "object", properties: { from: whole } } } },
    (request) => rankClubs(pool, request.accountId!, pageOf(request.query.from)));

  app.get<{ Querystring: { scope?: Scope; from?: string } }>(
    "/api/rankings/players",
    { ...options, schema: { querystring: { type: "object", properties: { scope: { enum: ["all", "season"] }, from: whole } } } },
    ({ accountId, query }) => rankPlayers(pool, accountId!, query.scope ?? "all", pageOf(query.from), now()));
}
