import { readFileSync } from "node:fs";
import type pg from "pg";
import { afterEach, expect, test, vi } from "vitest";
import { buildApp } from "../src/app.ts";
import type { Config } from "../src/config.ts";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

const NOTHING = { host: null, publisher: null, contact: null };

function start(query: () => Promise<unknown>, lines: string[] = [], legal: Config["legal"] = NOTHING) {
  return buildApp({
    config: { databaseUrl: "postgres://x/y", baseUrl: "https://game.example", port: 3000, mail: null, legal, testMode: false },
    pool: { query } as unknown as pg.Pool,
    now: () => new Date("2027-01-01T12:00:00Z"),
    logStream: { write: (line) => void lines.push(line) },
  });
}

afterEach(() => {
  vi.useRealTimers();
});

test("health is 200 when the database answers", async () => {
  const app = await start(async () => ({ rows: [] }));
  const response = await app.inject("/api/health");
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: "ok", version });
});

test("health is 503 when the database fails, without details", async () => {
  const app = await start(async () => {
    throw new Error("password hunter2 refused");
  });
  const response = await app.inject("/api/health");
  expect(response.statusCode).toBe(503);
  expect(response.json()).toEqual({ status: "unavailable", version });
});

test("health is 503 after 2 seconds of silence", async () => {
  const app = await start(() => new Promise(() => {}));
  await app.ready();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let status = 0;
  const pending = app.inject("/api/health").then((response) => {
    status = response.statusCode;
  });
  await new Promise((resolve) => setImmediate(resolve));
  await vi.advanceTimersByTimeAsync(1900);
  expect(status).toBe(0);
  await vi.advanceTimersByTimeAsync(200);
  await pending;
  expect(status).toBe(503);
});

test("the legal details are open to all, with the address of the source code", async () => {
  const legal = { host: "Example Hosting, 1 Example Street", publisher: null, contact: "hello@game.example" };
  const app = await start(async () => ({ rows: [] }), [], legal);
  const response = await app.inject("/api/legal");
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ ...legal, source: "https://github.com/AtiCommunity/application_stadiumlegends" });
});

test("an unknown /api address is a JSON 404", async () => {
  const app = await start(async () => ({ rows: [] }));
  const response = await app.inject("/api/nope");
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({ error: "not_found" });
});

test.each(["/api/health", "/api/nope"])("the log of %s never contains the query string", async (path) => {
  const lines: string[] = [];
  const app = await start(async () => ({ rows: [] }), lines);
  await app.inject(`${path}?token=secret`);
  expect(lines.join("")).toContain("/api/");
  expect(lines.join("")).not.toContain("secret");
});
