import { readFileSync } from "node:fs";
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import type pg from "pg";
import type { Health } from "./api.ts";
import type { Config } from "./config.ts";

export interface Deps {
  config: Config;
  pool: pg.Pool;
  now(): Date;
  logStream?: { write(line: string): void };
}

const HEALTH_TIMEOUT_MS = 2000;

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

// A query string may carry secrets: only the path is logged.
const pathOf = (url: string) => url.split("?")[0]!;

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

export async function buildApp(deps: Deps): Promise<FastifyInstance> {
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
    const status = error.statusCode ?? 500;
    if (error.validation || status < 500) {
      return reply.code(error.validation ? 400 : status).send({ error: "invalid_request" });
    }
    request.log.error({ errorName: error.name, frames: frames(error) }, "internal error");
    return reply.code(500).send({ error: "internal" });
  });
  // The default handler logs the whole address.
  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: "not_found" }));

  app.get("/api/health", async (_request, reply) => {
    const ok = await databaseAnswers(deps.pool);
    const health: Health = { status: ok ? "ok" : "unavailable", version };
    return reply.code(ok ? 200 : 503).send(health);
  });

  return app;
}
