import type { FastifyInstance } from "fastify";
import type { Me, NewPlayer, PlayerChanges } from "../api.ts";
import type { Deps } from "../app.ts";
import { createGuest, nicknameIsFree, readPlayer, updatePlayer } from "../accounts/accounts.ts";
import { findById } from "../accounts/permanent.ts";
import { checkMessage } from "../accounts/message.ts";
import { checkNickname } from "../accounts/nickname.ts";
import { COUNTRIES } from "../content/countries.ts";
import { PASSING_STYLES, TACKLING_STYLES } from "../game/styles.ts";
import { isLook, POSITIONS } from "../look.ts";
import type { SessionCookie } from "../security/guard.ts";

const position = { type: "string", enum: POSITIONS };
// The content of a look is checked by isLook.
const look = { type: "object" };
const nationality = { type: "string", enum: COUNTRIES };

const creation = {
  type: "object",
  additionalProperties: false,
  required: ["nickname", "position", "look", "nationality"],
  properties: { nickname: { type: "string", maxLength: 200 }, position, look, nationality },
};
const change = { type: "object", additionalProperties: false, minProperties: 1, properties: { position, look, nationality, words: { type: "string", maxLength: 1000 }, passingStyle: { type: "string", enum: PASSING_STYLES }, tacklingStyle: { type: "string", enum: TACKLING_STYLES } } };

export function playerRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie): void {
  const { pool, now } = deps;
  const mode = deps.config.testMode ? { testMode: true as const } : {};
  // Mobile networks put many people behind one address: wide enough for them, too narrow for a robot.
  const accountsLeft = app.createRateLimit({ max: 30, timeWindow: "1 hour" });

  app.get("/api/me", async (request, reply): Promise<Me> => {
    const current = await session.read(request, reply);
    if (!current) return { player: null, account: "none", ...mode };
    const { accountId, suspendedUntil } = current;
    const [player, account] = await Promise.all([readPlayer(pool, accountId), findById(pool, accountId)]);
    return account?.email
      ? { player, account: "permanent", email: account.email, ...mode, ...(suspendedUntil ? { suspendedUntil: suspendedUntil.toISOString() } : {}) }
      : { player, account: "guest", ...mode };
  });

  app.post<{ Body: NewPlayer }>(
    "/api/player",
    { schema: { body: creation }, config: { rateLimit: { max: 120, timeWindow: "10 minutes" } } },
    async (request, reply) => {
      const { body } = request;
      if (await session.read(request, reply) !== null) return reply.code(409).send({ error: "player_exists" });
      if (!isLook(body.look)) return reply.code(400).send({ error: "invalid_request" });
      const checked = checkNickname(body.nickname);
      if (typeof checked === "string") return reply.code(400).send({ error: `nickname_${checked}` });
      if (!await nicknameIsFree(pool, checked.key)) return reply.code(409).send({ error: "nickname_taken" });
      const limit = await accountsLeft(request);
      if (!limit.isAllowed && limit.isExceeded) return reply.code(429).send({ error: "too_many_requests" });

      const created = await createGuest(pool, { ...checked, position: body.position, look: body.look, nationality: body.nationality }, now());
      if (typeof created === "string") return reply.code(409).send({ error: created });
      session.write(reply, created.token);
      return reply.code(201).send(created.player);
    },
  );

  app.patch<{ Body: PlayerChanges }>(
    "/api/player",
    { schema: { body: change }, preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } },
    async (request, reply) => {
      const { body } = request;
      if (body.look !== undefined && !isLook(body.look)) return reply.code(400).send({ error: "invalid_request" });
      const words = body.words === undefined ? undefined : checkMessage(body.words);
      // Nothing left to say: what was written goes away.
      if (typeof words === "string" && words !== "empty") return reply.code(400).send({ error: `message_${words}` });
      const changes = words === undefined ? body : { ...body, words: words === "empty" ? "" : words.text };
      const player = await updatePlayer(pool, request.accountId!, changes, now());
      return player ?? reply.code(404).send({ error: "not_found" });
    },
  );
}
