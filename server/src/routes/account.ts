/** Sign-up, login, reset and deletion. No answer tells whether an address is known. */
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Locale } from "../api.ts";
import type { Deps } from "../app.ts";
import { hashPassword, passwordFits, verifyPassword } from "../accounts/password.ts";
import { confirmAccount, deleteAccount, findByEmail, findById, resetPassword } from "../accounts/permanent.ts";
import { createSession } from "../accounts/sessions.ts";
import { createToken } from "../accounts/tokens.ts";
import { MESSAGES } from "../mail/messages.ts";
import { createCounter } from "../security/counter.ts";
import type { SessionCookie } from "../security/guard.ts";

const MINUTE = 60_000;

const text = { type: "string", maxLength: 1000 };
const locale = { type: "string", enum: ["en", "fr"] satisfies Locale[] };
const form = <Fields extends Record<string, object>>(properties: Fields, required = Object.keys(properties)) =>
  ({ body: { type: "object", additionalProperties: false, required, properties } });

// One address and nothing else: no list, no name, no line break.
const ADDRESS = /^[^\s@,;:<>()[\]\\"]+@[^\s@,;:<>()[\]\\"]+\.[^\s@,;:<>()[\]\\"]+$/;

/** The address in its only form, or null when it is not one. */
function readAddress(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && ADDRESS.test(email) ? email : null;
}

export function accountRoutes(app: FastifyInstance, deps: Deps, session: SessionCookie): void {
  const { pool, now, mailer, config } = deps;
  const limit = (max: number) => ({ rateLimit: { max, timeWindow: "10 minutes" } });

  const mails = createCounter({ max: 3, windowMs: 60 * MINUTE, now });
  // Per address and visitor, so that nobody can lock someone else out; then wider, against a crowd of visitors or addresses.
  const failures = {
    pair: createCounter({ max: 10, windowMs: 15 * MINUTE, now }),
    email: createCounter({ max: 100, windowMs: 15 * MINUTE, now }),
    visitor: createCounter({ max: 50, windowMs: 15 * MINUTE, now }),
  };

  const refuse = (reply: FastifyReply, status: number, error: string) => reply.code(status).send({ error });

  /** Sends without making the visitor wait: the time taken would tell whether the address is known. */
  function sendMail(request: FastifyRequest, to: string, message: { subject: string; text: string }): void {
    mailer!.send({ to, ...message }).catch((error: unknown) => {
      request.log.error({ errorName: error instanceof Error ? error.name : "unknown" }, "mail not sent");
    });
  }

  const mailLeft = (email: string) => {
    if (mails.isFull(email)) return false;
    mails.add(email);
    return true;
  };

  /** Checks a password, and counts the failures. */
  async function check(ip: string, email: string, password: string, hash: string | null): Promise<"right" | "wrong" | "blocked"> {
    const pair = `${ip} ${email}`;
    if (failures.pair.isFull(pair) || failures.email.isFull(email) || failures.visitor.isFull(ip)) return "blocked";
    // Counted before the answer: simultaneous tries do not slip through.
    failures.pair.add(pair);
    if (await verifyPassword(password, hash)) {
      failures.pair.forget(pair);
      return "right";
    }
    failures.email.add(email);
    failures.visitor.add(ip);
    return "wrong";
  }

  const answerFailure = (reply: FastifyReply, result: "wrong" | "blocked") =>
    result === "blocked" ? refuse(reply, 429, "too_many_requests") : refuse(reply, 401, "wrong_credentials");

  app.post<{ Body: { email: string; password: string; locale: Locale } }>(
    "/api/account/sign-up",
    { schema: form({ email: text, password: text, locale }), preHandler: session.require, config: limit(20) },
    async (request, reply) => {
      const { body } = request;
      if (!mailer) return refuse(reply, 503, "mail_unavailable");
      const email = readAddress(body.email);
      if (email === null) return refuse(reply, 400, "invalid_email");
      if (!passwordFits(body.password)) return refuse(reply, 400, "password_length");
      const accountId = request.accountId!;
      if ((await findById(pool, accountId))?.email) return refuse(reply, 409, "already_permanent");

      const passwordHash = await hashPassword(body.password);
      if (mailLeft(email)) {
        const messages = MESSAGES[body.locale];
        if (await findByEmail(pool, email)) sendMail(request, email, messages.exists(`${config.baseUrl}/login`));
        else {
          const token = await createToken(pool, { kind: "confirm", accountId, email, passwordHash }, now());
          sendMail(request, email, messages.confirm(`${config.baseUrl}/confirm#token=${token}`));
        }
      }
      return reply.code(202).send();
    },
  );

  app.post<{ Body: { token: string } }>(
    "/api/account/confirm",
    { schema: form({ token: text }), config: limit(60) },
    async (request, reply) =>
      await confirmAccount(pool, request.body.token, now()) ? reply.code(204).send() : refuse(reply, 410, "link_expired"),
  );

  app.post<{ Body: { email: string; password: string } }>(
    "/api/account/login",
    { schema: form({ email: text, password: text }), config: limit(120) },
    async (request, reply) => {
      const email = readAddress(request.body.email);
      if (email === null) return refuse(reply, 400, "invalid_email");
      const account = await findByEmail(pool, email);
      const result = await check(request.ip, email, request.body.password, account?.passwordHash ?? null);
      if (result !== "right") return answerFailure(reply, result);
      await session.end(request, reply);
      session.write(reply, await createSession(pool, account!.accountId, now()));
      return reply.code(204).send();
    },
  );

  app.post("/api/account/logout", { config: limit(60) }, async (request, reply) => {
    await session.end(request, reply);
    return reply.code(204).send();
  });

  app.post<{ Body: { email: string; locale: Locale } }>(
    "/api/account/forgot",
    { schema: form({ email: text, locale }), config: limit(20) },
    async (request, reply) => {
      if (!mailer) return refuse(reply, 503, "mail_unavailable");
      const email = readAddress(request.body.email);
      if (email === null) return refuse(reply, 400, "invalid_email");
      const account = await findByEmail(pool, email);
      if (account && mailLeft(email)) {
        const token = await createToken(pool, { kind: "reset", accountId: account.accountId }, now());
        sendMail(request, email, MESSAGES[request.body.locale].reset(`${config.baseUrl}/reset#token=${token}`));
      }
      return reply.code(202).send();
    },
  );

  app.post<{ Body: { token: string; password: string } }>(
    "/api/account/reset",
    { schema: form({ token: text, password: text }), config: limit(60) },
    async (request, reply) => {
      const { token, password } = request.body;
      if (!passwordFits(password)) return refuse(reply, 400, "password_length");
      const opened = await resetPassword(pool, token, await hashPassword(password), now());
      if (opened === null) return refuse(reply, 410, "link_expired");
      session.write(reply, opened);
      return reply.code(204).send();
    },
  );

  app.delete<{ Body: { password?: string } }>(
    "/api/account",
    { schema: form({ password: text }, []), preHandler: session.require, config: limit(30) },
    async (request, reply) => {
      const account = await findById(pool, request.accountId!);
      if (account?.email) {
        const result = await check(request.ip, account.email, request.body.password ?? "", account.passwordHash);
        if (result !== "right") return answerFailure(reply, result);
      }
      await deleteAccount(pool, request.accountId!);
      await session.end(request, reply);
      return reply.code(204).send();
    },
  );
}
