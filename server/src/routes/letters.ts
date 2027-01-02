import type { FastifyInstance } from "fastify";
import { checkLetter, checkMessage } from "../accounts/message.ts";
import type { Deps } from "../app.ts";
import { SETTINGS } from "../game/settings.ts";
import { blockSender, openLetter, readLetters, removeLetter, sendLetter, unblockSender } from "../letters/letters.ts";
import type { SessionCookie } from "../security/guard.ts";

interface NewLetter {
  to: string;
  subject: string;
  text: string;
}

const body = {
  type: "object",
  additionalProperties: false,
  required: ["to", "subject", "text"],
  properties: { to: { type: "string", maxLength: 200 }, subject: { type: "string", maxLength: 1000 }, text: { type: "string", maxLength: 5000 } },
};
const numberIn = (id: string) => (/^[1-9]\d{0,14}$/.test(id) ? Number(id) : 0);

/** One that is no longer there is already read, removed or blocked. */
export function letterRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  const options = { preHandler: session.require, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.get("/api/letters", options, ({ accountId }) => readLetters(pool, accountId!));

  app.post<{ Body: NewLetter }>("/api/letters", { ...options, schema: { body } }, async ({ accountId, body: { to, subject, text } }, reply) => {
    const [title, content] = [checkMessage(subject, SETTINGS.letters.subjectLength), checkLetter(text)];
    for (const checked of [title, content]) {
      if (typeof checked === "string") return reply.code(400).send({ error: `letter_${checked}` });
    }
    const letter = { to, subject: (title as { text: string }).text, text: (content as { text: string }).text };
    return await sendLetter(pool, accountId!, letter, now()) ? reply.code(204).send() : reply.code(404).send({ error: "no_such_player" });
  });

  for (const [method, path, change] of [
    ["POST", "/api/letters/:id/read", openLetter], ["POST", "/api/letters/:id/block", blockSender], ["DELETE", "/api/letters/:id", removeLetter],
  ] as const) {
    app.route<{ Params: { id: string } }>({ method, url: path, ...options, handler: async ({ accountId, params }) => {
      await change(pool, accountId!, numberIn(params.id));
      return readLetters(pool, accountId!);
    } });
  }

  app.delete<{ Params: { nickname: string } }>("/api/blocked/:nickname", options, async ({ accountId, params }) => {
    await unblockSender(pool, accountId!, params.nickname);
    return readLetters(pool, accountId!);
  });
}
