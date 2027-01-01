import type { FastifyReply, FastifyRequest } from "fastify";
import type { Deps } from "../app.ts";
import { endSession, readSession, SESSION_SECONDS, type Session } from "../accounts/sessions.ts";

declare module "fastify" {
  interface FastifyRequest {
    accountId?: number;
  }
}

/** Every request that changes something must come from the site's own pages, on top of the SameSite cookie. */
export function sameOrigin(origin: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.method !== "GET" && request.method !== "HEAD" && request.headers.origin !== origin) {
      return reply.code(403).send({ error: "bad_origin" });
    }
  };
}

export type SessionCookie = ReturnType<typeof sessionCookie>;

/** Reads and writes the browser's session. */
export function sessionCookie({ config, pool, now }: Deps) {
  // Browsers only accept the "__Host-" prefix over HTTPS; it ties the cookie to this exact site.
  const secure = config.baseUrl.startsWith("https:");
  const name = secure ? "__Host-stadium" : "stadium";
  const options = { httpOnly: true, secure, sameSite: "lax", path: "/" } as const;

  const write = (reply: FastifyReply, token: string) => reply.setCookie(name, token, { ...options, maxAge: SESSION_SECONDS });

  /** The session of this browser, or null. */
  async function read(request: FastifyRequest, reply: FastifyReply): Promise<Session | null> {
    const token = request.cookies[name];
    if (!token) return null;
    const session = await readSession(pool, token, now());
    if (!session) reply.clearCookie(name, options);
    else if (session.renewed) write(reply, token);
    return session;
  }

  /** Forgets the session, on the server and in the browser. */
  async function end(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const token = request.cookies[name];
    if (!token) return;
    await endSession(pool, token);
    reply.clearCookie(name, options);
  }

  const requireWhen = (suspendedToo: boolean) => async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await read(request, reply);
    if (!session) return reply.code(401).send({ error: "no_session" });
    if (session.suspendedUntil && !suspendedToo) return reply.code(403).send({ error: "suspended" });
    request.accountId = session.accountId;
  };

  return {
    write,
    read,
    end,
    /** Hook of the routes that need an account: sets `request.accountId`, or answers 401, or 403 during a suspension. */
    require: requireWhen(false),
    /** The same, for what nobody can be kept from. */
    requireEvenSuspended: requireWhen(true),
  };
}
