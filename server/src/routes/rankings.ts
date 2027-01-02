import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { COUNTRIES } from "../content/countries.ts";
import { rankClubs, readLeague } from "../leagues/read.ts";
import { rankNation, rankPlayers } from "../rankings/read.ts";
import type { SessionCookie } from "../security/guard.ts";

const whole = { type: "string", pattern: "^[1-9]\\d{0,5}$" };

/** What every ranking accepts: a page, and whether the players of the game are hidden. */
const reading = { from: whole, fictional: { enum: ["hidden"] } };
interface Reading {
  from?: string;
  fictional?: "hidden";
}

const pageOf = (from: string | undefined) => (from === undefined ? null : Number(from));

export function rankingRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.get<{ Params: { level: string; division: string } }>(
    "/api/leagues/:level/:division", { ...options, schema: { params: { type: "object", properties: { level: whole, division: whole } } } },
    async ({ params: { level, division } }, reply) => await readLeague(pool, Number(level), Number(division), now()) ?? reply.code(404).send({ error: "not_found" }));

  app.get<{ Querystring: Reading }>(
    "/api/rankings/clubs", { ...options, schema: { querystring: { type: "object", properties: reading } } },
    (request) => rankClubs(pool, request.accountId!, pageOf(request.query.from), request.query.fictional !== "hidden"));

  app.get<{ Querystring: Reading & { scope?: "all" | "season" } }>(
    "/api/rankings/players",
    { ...options, schema: { querystring: { type: "object", properties: { scope: { enum: ["all", "season"] }, ...reading } } } },
    ({ accountId, query }) => rankPlayers(pool, accountId!, query.scope ?? "all", pageOf(query.from), query.fictional !== "hidden", now()));

  app.get<{ Querystring: Reading & { country?: string } }>(
    "/api/rankings/nation",
    { ...options, schema: { querystring: { type: "object", properties: { country: { enum: COUNTRIES }, ...reading } } } },
    ({ accountId, query }) => rankNation(pool, accountId!, query.country ?? null, pageOf(query.from), query.fictional !== "hidden", now()));
}
