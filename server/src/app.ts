import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import staticFiles from "@fastify/static";
import Fastify, { type FastifyError, type FastifyInstance, type FastifyRequest } from "fastify";
import type pg from "pg";
import type { Health } from "./api.ts";
import type { Config } from "./config.ts";
import { CONTENT_POLICY } from "./content-policy.ts";
import type { Mailer } from "./mail/mailer.ts";
import { accountRoutes } from "./routes/account.ts";
import { createActions } from "./progress/actions.ts";
import { Refusal } from "./progress/refusal.ts";
import { clubRoutes } from "./routes/clubs.ts";
import { profileRoutes } from "./routes/profiles.ts";
import { legalRoutes } from "./routes/legal.ts";
import { rankingRoutes } from "./routes/rankings.ts";
import { matchRoutes } from "./routes/matches.ts";
import { playerRoutes } from "./routes/player.ts";
import { progressRoutes } from "./routes/progress.ts";
import { letterRoutes } from "./routes/letters.ts";
import { reportRoutes } from "./routes/reports.ts";
import { shopRoutes } from "./routes/shop.ts";
import { testRoutes } from "./routes/test.ts";
import { sameOrigin, sessionCookie } from "./security/guard.ts";
import { createMailbox } from "./test-mode.ts";

export interface Deps {
  config: Config;
  pool: pg.Pool;
  now(): Date;
  /** Absent: no mail server is set, and accounts stay guests. */
  mailer?: Mailer;
  /** Folder of the built site. */
  webRoot?: string;
  logStream?: { write(line: string): void };
}

// The built site, next to the server (in the image as in the repository).
const WEB_ROOT = fileURLToPath(new URL("../../web/dist/", import.meta.url));

const HEALTH_TIMEOUT_MS = 2000;

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

// A query string may carry secrets: only the path is logged.
const pathOf = (url: string) => url.split("?")[0]!;

const isUnder = (folder: string, url: string) => pathOf(url) === folder || url.startsWith(`${folder}/`);

/** The site decides what a page address shows, unknown ones included: they all get the same file. */
const wantsPage = (request: FastifyRequest) =>
  (request.method === "GET" || request.method === "HEAD")
  && !isUnder("/api", request.url)
  && !isUnder("/assets", request.url)
  && (request.headers.accept ?? "").includes("text/html");

// The first line of a stack repeats the message, which may hold private data.
const frames = (error: Error) => (error.stack ?? "").split("\n").filter((line) => line.startsWith("    at ")).join("\n");

async function databaseAnswers(pool: pg.Pool): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const silence = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), HEALTH_TIMEOUT_MS);
  });
  try {
    return await Promise.race([pool.query("SELECT 1").then(() => true), silence]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function buildApp(given: Deps): Promise<FastifyInstance> {
  const mailbox = given.config.testMode && !given.mailer ? createMailbox() : null;
  const deps = mailbox ? { ...given, mailer: mailbox } : given;
  const app = Fastify({
    logger: {
      level: "info",
      stream: deps.logStream ?? process.stdout,
      serializers: {
        req: (request) => ({ method: request.method, url: pathOf(request.url) }),
        res: (reply) => ({ statusCode: reply.statusCode }),
      },
    },
    // Only a proxy on the private network (Caddy) may announce the visitor's address.
    trustProxy: "loopback,uniquelocal",
    bodyLimit: 16 * 1024,
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof Refusal) return reply.code(409).send({ error: error.code });
    const status = error.statusCode ?? 500;
    if (status === 429) return reply.code(429).send({ error: "too_many_requests" });
    if (error.validation || status < 500) {
      return reply.code(error.validation ? 400 : status).send({ error: "invalid_request" });
    }
    request.log.error({ errorName: error.name, frames: frames(error) }, "internal error");
    return reply.code(500).send({ error: "internal" });
  });
  // The default handler logs the whole address.
  const webRoot = deps.webRoot ?? WEB_ROOT;
  const siteBuilt = existsSync(join(webRoot, "index.html"));
  app.setNotFoundHandler((request, reply) =>
    siteBuilt && wantsPage(request) ? reply.code(200).sendFile("index.html") : reply.code(404).send({ error: "not_found" }));

  app.addHook("onSend", async (request, reply) => {
    reply.header("content-security-policy", CONTENT_POLICY);
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "no-referrer");
    if (isUnder("/api", request.url)) reply.header("cache-control", "no-store");
    // Files under /assets/ have a fingerprint in their name: their content never changes.
    else if (isUnder("/assets", request.url) && reply.statusCode < 400) {
      reply.header("cache-control", "public, max-age=31536000, immutable");
    } else reply.header("cache-control", "no-cache");
  });
  app.addHook("onRequest", sameOrigin(deps.config.baseUrl));
  await app.register(cookie);
  // Each route sets its own limit.
  await app.register(rateLimit, { global: false });
  if (siteBuilt) {
    await app.register(staticFiles, { root: webRoot, cacheControl: false, index: false });
    app.get("/", (_request, reply) => reply.sendFile("index.html"));
  } else app.log.warn("the site is not built: only the API answers");

  app.get("/api/health", async (_request, reply) => {
    const ok = await databaseAnswers(deps.pool);
    const health: Health = { status: ok ? "ok" : "unavailable", version };
    return reply.code(ok ? 200 : 503).send(health);
  });

  legalRoutes(app, deps);
  const session = sessionCookie(deps);
  playerRoutes(app, deps, session);
  accountRoutes(app, deps, session);
  const actions = createActions(deps);
  progressRoutes(app, deps, session, actions);
  shopRoutes(app, deps, session, actions);
  matchRoutes(app, deps, session);
  clubRoutes(app, deps, session);
  rankingRoutes(app, deps, session);
  profileRoutes(app, deps, session);
  letterRoutes(app, deps, session);
  reportRoutes(app, deps, session);
  if (deps.config.testMode) testRoutes(app, deps, session, mailbox);

  return app;
}
