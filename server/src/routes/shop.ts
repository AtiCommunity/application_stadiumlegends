import type { FastifyInstance } from "fastify";
import type { ShopAnswer } from "../api.ts";
import type { Deps } from "../app.ts";
import type { Actions } from "../progress/actions.ts";
import { keptAs } from "../game/gear.ts";
import { readState } from "../progress/player.ts";
import { buy, eat, renew, sell, showShop, wear } from "../progress/shop.ts";
import type { SessionCookie } from "../security/guard.ts";

const id = { type: "string", maxLength: 100 };
const body = (properties: Record<string, object>) =>
  ({ body: { type: "object", additionalProperties: false, required: Object.keys(properties), properties } });

export function shopRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie, { act }: Actions): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  async function shopping(accountId: number, action: Parameters<Actions["act"]>[1]): Promise<ShopAnswer | null> {
    const done = await act(accountId, action);
    return done && { shop: showShop(done.state, new Date(done.progress.now)), progress: done.progress };
  }

  app.get("/api/shop", options, async (request, reply) => {
    const now = deps.now();
    const state = await readState(deps.pool, request.accountId!, now);
    return state ? showShop(state, now) : reply.code(401).send({ error: "no_session" });
  });

  app.post<{ Body: { item: string } }>("/api/shop/buy", { ...options, schema: body({ item: id }) }, async (request, reply) =>
    await shopping(request.accountId!, (client, state, now) => buy(client, state, keptAs(request.body.item), now))
      ?? reply.code(401).send({ error: "no_session" }));

  app.post<{ Body: { counter: "gear" | "snacks" } }>("/api/shop/renew", { ...options, schema: body({ counter: { enum: ["gear", "snacks"] } }) }, async (request, reply) =>
    await shopping(request.accountId!, (client, state, now) => renew(client, state, request.body.counter, now)) ?? reply.code(401).send({ error: "no_session" }));

  app.post<{ Body: { item: string } }>("/api/shop/sell", { ...options, schema: body({ item: id }) }, async (request, reply) =>
    await shopping(request.accountId!, (client, state, now) => sell(client, state, keptAs(request.body.item), now))
      ?? reply.code(401).send({ error: "no_session" }));

  app.post<{ Body: { item: string; worn: boolean } }>(
    "/api/shop/wear", { ...options, schema: body({ item: id, worn: { type: "boolean" } }) }, async (request, reply) =>
      await shopping(request.accountId!, (client, state) => wear(client, state, keptAs(request.body.item), request.body.worn))
        ?? reply.code(401).send({ error: "no_session" }));

  app.post<{ Body: { food: string } }>("/api/shop/eat", { ...options, schema: body({ food: id }) }, async (request, reply) =>
    await shopping(request.accountId!, (client, state, now) => eat(client, state, request.body.food, now))
      ?? reply.code(401).send({ error: "no_session" }));
}
