import type pg from "pg";
import type { Progress } from "../../src/api.ts";
import { buildApp } from "../../src/app.ts";
import { migrate } from "../../src/db/migrate.ts";
import type { Skill } from "../../src/game/skills.ts";
import type { Mail } from "../../src/mail/mailer.ts";
import { FEATURES, type Look } from "../../src/look.ts";

export const ORIGIN = "https://game.example";
export const LOOK = Object.fromEntries(FEATURES.map((feature) => [feature, 1])) as Look;

/** A server on an empty database, with a clock the test can move. */
export async function startGame(pool: pg.Pool, { mail = true, testMode = false } = {}) {
  await migrate(pool);
  const clock = { now: new Date("2027-01-04T12:00:00Z") };
  const lines: string[] = [];
  const mails: Mail[] = [];
  let mailFailure: string | null = null;
  const app = await buildApp({
    config: { databaseUrl: "postgres://unused", baseUrl: ORIGIN, port: 3000, mail: null, legal: { host: null, publisher: null, contact: null }, testMode },
    pool,
    now: () => clock.now,
    ...(mail ? {
      mailer: {
        send: async (message: Mail) => {
          if (mailFailure !== null) throw new Error(mailFailure);
          mails.push(message);
        },
      },
    } : {}),
    webRoot: "/nowhere",
    logStream: { write: (line) => void lines.push(line) },
  });
  return {
    app,
    clock,
    /** Everything sent, oldest first. */
    mails,
    /** The token of the last link sent. */
    lastToken: () => /#token=([\w-]+)/.exec(mails.at(-1)?.text ?? "")?.[1] ?? "no link",
    breakMail: (message: string) => {
      mailFailure = message;
    },
    log: () => lines.join(""),
    wait: (days: number) => {
      clock.now = new Date(clock.now.getTime() + days * 86_400_000);
    },
    /** A browser: it keeps its cookies. */
    browser: (ip = "203.0.113.1") => {
      const jar = new Map<string, string>();
      return {
        jar,
        async send(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, body?: object, headers: Record<string, string> = {}) {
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

export const player = (nickname: string) => ({ nickname, position: "forward", look: LOOK, nationality: "FR" });

type Browser = ReturnType<Awaited<ReturnType<typeof startGame>>["browser"]>;

/** Starts a training of ten minutes, after moving to a draw that offers it. */
export async function train(pool: pg.Pool, browser: Browser, skill: Skill) {
  const offered = async () => (await browser.send("GET", "/api/progress")).json<Progress>().trainings.some((offer) => offer.skill === skill && offer.minutes === 10);
  while (!await offered()) await pool.query("UPDATE players SET training_draw = training_draw + 1");
  return browser.send("POST", "/api/training", { skill });
}
