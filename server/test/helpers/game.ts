import type pg from "pg";
import { buildApp } from "../../src/app.ts";
import { migrate } from "../../src/db/migrate.ts";
import { FEATURES, type Look } from "../../src/look.ts";

export const ORIGIN = "https://game.example";
export const LOOK = Object.fromEntries(FEATURES.map((feature) => [feature, 1])) as Look;

/** A server on an empty database, with a clock the test can move. */
export async function startGame(pool: pg.Pool) {
  await migrate(pool);
  const clock = { now: new Date("2027-01-04T12:00:00Z") };
  const lines: string[] = [];
  const app = await buildApp({
    config: { databaseUrl: "postgres://unused", baseUrl: ORIGIN, port: 3000 },
    pool,
    now: () => clock.now,
    webRoot: "/nowhere",
    logStream: { write: (line) => void lines.push(line) },
  });
  return {
    app,
    clock,
    log: () => lines.join(""),
    wait: (days: number) => {
      clock.now = new Date(clock.now.getTime() + days * 86_400_000);
    },
    /** A browser: it keeps its cookies. */
    browser: (ip = "203.0.113.1") => {
      const jar = new Map<string, string>();
      return {
        jar,
        async send(method: "GET" | "POST" | "PATCH" | "DELETE", url: string, body?: object, headers: Record<string, string> = {}) {
          const response = await app.inject({
            method,
            url,
            headers: { ...(method === "GET" ? {} : { origin: ORIGIN }), "x-forwarded-for": ip, ...headers },
            cookies: Object.fromEntries(jar),
            ...(body ? { payload: body } : {}),
          });
          for (const cookie of response.cookies) {
            if (cookie.value === "" || cookie.maxAge === 0) jar.delete(cookie.name);
            else jar.set(cookie.name, cookie.value);
          }
          return response;
        },
      };
    },
  };
}

export const player = (nickname: string) => ({ nickname, position: "forward", look: LOOK });
