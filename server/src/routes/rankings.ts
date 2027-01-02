import type { FastifyInstance } from "fastify";
import type { Deps } from "../app.ts";
import { COUNTRIES } from "../content/countries.ts";
import { rankClubs, readLeague } from "../leagues/read.ts";
import { rankNation, rankPlayers } from "../rankings/read.ts";
import { POSITIONS, type Position } from "../look.ts";
import type { SessionCookie } from "../security/guard.ts";

const whole = { type: "string", pattern: "^[1-9]\\d{0,5}$" };

/** What every ranking accepts: a page, and whether the players of the game are hidden. */
const reading = { from: whole, fictional: { enum: ["hidden"] } };
interface Reading {
  from?: string;
  fictional?: "hidden";
}
/** What the rankings of players accept besides. */
const readingPlayers = { ...reading, position: { enum: POSITIONS } };
interface ReadingPlayers extends Reading {
  position?: Position;
}

const fieldOf = ({ position = null, fictional }: Omit<ReadingPlayers, "position"> & { position?: Position | null }) => ({ position, fictional: fictional !== "hidden" });
const pageOf = (from: string | undefined) => (from === undefined ? null : Number(from));

export function rankingRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.get<{ Params: { level: string; division: string } }>(
    "/api/leagues/:level/:division", { ...options, schema: { params: { type: "object", properties: { level: whole, division: whole } } } },
    async ({ params: { level, division } }, reply) => await readLeague(pool, Number(level), Number(division), now()) ?? reply.code(404).send({ error: "not_found" }));

  app.get<{ Querystring: Reading }>(
    "/api/rankings/clubs", { ...options, schema: { querystring: { type: "object", properties: reading } } },
    (request) => rankClubs(pool, request.accountId!, pageOf(request.query.from), request.query.fictional !== "hidden"));

  app.get<{ Querystring: ReadingPlayers & { scope?: "all" | "season" } }>(
    "/api/rankings/players",
    { ...options, schema: { querystring: { type: "object", properties: { scope: { enum: ["all", "season"] }, ...readingPlayers } } } },
    ({ accountId, query }) => rankPlayers(pool, accountId!, { scope: query.scope ?? "all", ...fieldOf(query) }, pageOf(query.from), now()));

  app.get<{ Querystring: ReadingPlayers & { country?: string } }>(
    "/api/rankings/nation",
    { ...options, schema: { querystring: { type: "object", properties: { country: { enum: COUNTRIES }, ...readingPlayers } } } },
    ({ accountId, query }) => rankNation(pool, accountId!, query.country ?? null, fieldOf(query), pageOf(query.from), now()));
}
