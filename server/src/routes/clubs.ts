import type { FastifyInstance, FastifyReply } from "fastify";
import { checkMessage, checkWords } from "../accounts/message.ts";
import { checkNickname } from "../accounts/nickname.ts";
import type { AskedMatch, Chat } from "../api.ts";
import type { Deps } from "../app.ts";
import { readChat, removeMessage, writeMessage } from "../clubs/chat.ts";
import { foundClub, joinClub, leaveClub, withdrawRequest } from "../clubs/members.ts";
import { buyUpgrade, donate } from "../clubs/money.ts";
import { listClubs, readCard, readClub } from "../clubs/read.ts";
import { allowShirt, answerRequest, appoint, changeShirt, editClub, exclude, setLineup } from "../clubs/roles.ts";
import { askFriendly } from "../matches/friendlies.ts";
import { isCrest, isShirt } from "../content/clubs.ts";
import { UPGRADES, type Currency, type Role, type Upgrade } from "../game/club.ts";
import { FORMATIONS, type Formation } from "../game/formation.ts";
import { SETTINGS } from "../game/settings.ts";
import { TACTICS, type Tactic } from "../game/tactics.ts";
import type { SessionCookie } from "../security/guard.ts";

const creation = {
  type: "object",
  additionalProperties: false,
  required: ["name", "crest", "open"],
  // The content of a crest is checked by isCrest.
  properties: { name: { type: "string", maxLength: 200 }, crest: { type: "object" }, open: { type: "boolean" } },
};
const body = (properties: Record<string, object>, rest: object = { required: Object.keys(properties) }) =>
  ({ body: { type: "object", additionalProperties: false, properties, ...rest } });
const searching = { type: "object", properties: { search: { type: "string", maxLength: 100 } } };

/** Null for what cannot be the number of a club. */
const numberIn = (id: string) => (/^[1-9]\d{0,14}$/.test(id) ? Number(id) : null);

export function clubRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie): void {
  const { pool } = deps;
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  const show = async (reply: FastifyReply, accountId: number, id: number | null, now: Date) =>
    (id === null ? null : await readClub(pool, accountId, id, now)) ?? reply.code(404).send({ error: "not_found" });

  app.get<{ Querystring: { search?: string } }>("/api/clubs", { ...options, schema: { querystring: searching } }, (request) =>
    listClubs(pool, request.query.search ?? ""));

  app.get<{ Params: { id: string } }>("/api/clubs/:id", options, (request, reply) =>
    show(reply, request.accountId!, numberIn(request.params.id), deps.now()));

  app.post<{ Body: { name: string; crest: object; open: boolean } }>("/api/clubs", { ...options, schema: { body: creation } }, async (request, reply) => {
    const { name, crest, open } = request.body;
    if (!isCrest(crest)) return reply.code(400).send({ error: "invalid_request" });
    const checked = checkNickname(name, SETTINGS.club.nameLength);
    if (typeof checked === "string") return reply.code(400).send({ error: `club_name_${checked}` });
    const now = deps.now();
    const id = await foundClub(pool, request.accountId!, { name: checked.nickname, key: checked.key, crest, open }, now);
    return show(reply.code(201), request.accountId!, id, now);
  });

  app.post<{ Params: { id: string } }>("/api/clubs/:id/join", options, async (request, reply) => {
    const id = numberIn(request.params.id);
    const now = deps.now();
    return show(reply, request.accountId!, id !== null && await joinClub(pool, request.accountId!, id, now) ? id : null, now);
  });

  app.delete<{ Params: { id: string } }>("/api/clubs/:id/request", options, async (request, reply) => {
    const id = numberIn(request.params.id);
    if (id !== null) await withdrawRequest(pool, request.accountId!, id);
    return show(reply, request.accountId!, id, deps.now());
  });

  app.post<{ Params: { id: string } }>("/api/clubs/:id/friendly", options, async (request, reply) => {
    const match = await askFriendly(pool, request.accountId!, numberIn(request.params.id) ?? 0, deps.now());
    return match === null ? reply.code(404).send({ error: "not_found" }) : { match } satisfies AskedMatch;
  });

  const tell = (reply: FastifyReply, chat: Chat | null) => chat ?? reply.code(404).send({ error: "not_found" });

  app.get<{ Params: { id: string } }>("/api/clubs/:id/messages", options, async (request, reply) =>
    tell(reply, await readChat(pool, request.accountId!, numberIn(request.params.id) ?? 0)));

  app.post<{ Params: { id: string }; Body: { text: string } }>(
    "/api/clubs/:id/messages", { ...options, schema: body({ text: { type: "string", maxLength: 1000 } }) }, async (request, reply) => {
      const checked = checkMessage(request.body.text);
      if (typeof checked === "string") return reply.code(400).send({ error: `message_${checked}` });
      return tell(reply, await writeMessage(pool, request.accountId!, numberIn(request.params.id) ?? 0, checked.text, deps.now()));
    },
  );

  app.delete<{ Params: { id: string; message: string } }>("/api/clubs/:id/messages/:message", options, async (request, reply) =>
    tell(reply, await removeMessage(pool, request.accountId!, numberIn(request.params.id) ?? 0, numberIn(request.params.message) ?? 0)));

  app.post("/api/club/leave", options, async (request, reply) => {
    const now = deps.now();
    await leaveClub(pool, request.accountId!, now);
    return show(reply, request.accountId!, (await readCard(pool, request.accountId!))?.id ?? null, now);
  });

  app.post<{ Body: Partial<Record<Currency, number>> }>(
    "/api/club/donate",
    { ...options, schema: body({
      coins: { type: "integer", minimum: SETTINGS.club.minDonation, maximum: 1e9 },
      stars: { type: "integer", minimum: 1, maximum: 1e9 },
    }, { minProperties: 1, maxProperties: 1 }) },
    async (request, reply) => {
      const now = deps.now();
      const currency = request.body.stars === undefined ? "coins" : "stars";
      return show(reply, request.accountId!, await donate(pool, request.accountId!, currency, request.body[currency]!, now), now);
    },
  );

  app.post<{ Body: { upgrade: Upgrade } }>("/api/club/upgrade", { ...options, schema: body({ upgrade: { enum: UPGRADES } }) }, async (request, reply) => {
    const now = deps.now();
    return show(reply, request.accountId!, await buyUpgrade(pool, request.accountId!, request.body.upgrade, now), now);
  });

  app.post<{ Params: { id: string }; Body: { accept: boolean } }>(
    "/api/club/requests/:id", { ...options, schema: body({ accept: { type: "boolean" } }) }, async (request, reply) => {
      const now = deps.now();
      return show(reply, request.accountId!, await answerRequest(pool, request.accountId!, numberIn(request.params.id) ?? 0, request.body.accept, now), now);
    },
  );

  app.post<{ Params: { id: string }; Body: { role: Role } }>(
    "/api/club/members/:id/role", { ...options, schema: body({ role: { enum: ["president", "captain", "member"] } }) }, async (request, reply) =>
      show(reply, request.accountId!, await appoint(pool, request.accountId!, numberIn(request.params.id) ?? 0, request.body.role), deps.now()),
  );

  app.post<{ Params: { id: string }; Body: { allowed: boolean } }>(
    "/api/club/members/:id/shirt", { ...options, schema: body({ allowed: { type: "boolean" } }) }, async (request, reply) =>
      show(reply, request.accountId!, await allowShirt(pool, request.accountId!, numberIn(request.params.id) ?? 0, request.body.allowed), deps.now()),
  );

  // The content of a shirt is checked by isShirt.
  app.put<{ Body: { shirt: object } }>("/api/club/shirt", { ...options, schema: body({ shirt: { type: "object" } }) }, async (request, reply) => {
    const { shirt } = request.body;
    if (!isShirt(shirt)) return reply.code(400).send({ error: "invalid_request" });
    return show(reply, request.accountId!, await changeShirt(pool, request.accountId!, shirt), deps.now());
  });

  app.delete<{ Params: { id: string } }>("/api/club/members/:id", options, async (request, reply) => {
    const now = deps.now();
    return show(reply, request.accountId!, await exclude(pool, request.accountId!, numberIn(request.params.id) ?? 0, now), now);
  });

  app.put<{ Body: { formation: Formation; tactic: Tactic; places: (number | null)[] } }>(
    "/api/club/lineup",
    { ...options, schema: body({ formation: { enum: Object.keys(FORMATIONS) }, tactic: { enum: TACTICS }, places: { type: "array", minItems: 11, maxItems: 11, items: { type: ["integer", "null"], minimum: 1, maximum: 1e15 } } }) },
    async (request, reply) => {
      const chosen = request.body.places.filter((member) => member !== null);
      if (new Set(chosen).size < chosen.length) return reply.code(400).send({ error: "invalid_request" });
      return show(reply, request.accountId!, await setLineup(pool, request.accountId!, request.body), deps.now());
    },
  );

  app.patch<{ Body: { crest?: object; open?: boolean; words?: string } }>(
    "/api/club", { ...options, schema: body({ crest: { type: "object" }, open: { type: "boolean" }, words: { type: "string", maxLength: 1000 } }, { minProperties: 1 }) }, async (request, reply) => {
      const { crest, open } = request.body;
      const words = request.body.words === undefined ? undefined : checkWords(request.body.words);
      if (typeof words === "object") return reply.code(400).send(words);
      if (crest !== undefined && !isCrest(crest)) return reply.code(400).send({ error: "invalid_request" });
      return show(reply, request.accountId!, await editClub(pool, request.accountId!, { ...(crest && { crest }), ...(open !== undefined && { open }), ...(words !== undefined && { words }) }), deps.now());
    },
  );
}
