import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type pg from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "../src/app.ts";
import { CONTENT_POLICY } from "../src/content-policy.ts";

const html = { accept: "text/html,application/xhtml+xml" };
let webRoot: string;

beforeAll(() => {
  webRoot = mkdtempSync(join(tmpdir(), "stadium-site-"));
  mkdirSync(join(webRoot, "assets"));
  writeFileSync(join(webRoot, "index.html"), "<title>the page</title>");
  writeFileSync(join(webRoot, "assets/app-123.js"), "export {};");
});

afterAll(() => rmSync(webRoot, { recursive: true }));

const start = (root = webRoot) =>
  buildApp({
    config: { databaseUrl: "postgres://x/y", baseUrl: "https://game.example", port: 3000, mail: null, legal: { host: null, publisher: null, contact: null }, testMode: false },
    pool: { query: async () => ({ rows: [] }) } as unknown as pg.Pool,
    now: () => new Date("2027-01-01T12:00:00Z"),
    webRoot: root,
    logStream: { write: () => {} },
  });

test("GET / returns the page with the security headers", async () => {
  const response = await (await start()).inject("/");
  expect(response.statusCode).toBe(200);
  expect(response.body).toContain("the page");
  expect(response.headers).toMatchObject({
    "content-security-policy": CONTENT_POLICY,
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  });
});

test("a page address returns index.html with status 200", async () => {
  const response = await (await start()).inject({ url: "/club?tab=1", headers: html });
  expect(response.statusCode).toBe(200);
  expect(response.headers["content-type"]).toContain("text/html");
  expect(response.body).toContain("the page");
});

test("index.html is not cached, hashed assets are, API answers are never stored", async () => {
  const app = await start();
  const cache = async (url: string) => (await app.inject({ url, headers: html })).headers["cache-control"];
  expect(await cache("/")).toBe("no-cache");
  expect(await cache("/club")).toBe("no-cache");
  expect(await cache("/assets/app-123.js")).toBe("public, max-age=31536000, immutable");
  expect(await cache("/assets/nope.js")).toBe("no-cache");
  expect(await cache("/api/health")).toBe("no-store");
});

test.each(["/api", "/api/nope", "/api/nope?x=1", "/assets/nope.js"])("%s is a JSON 404, not the page", async (url) => {
  const response = await (await start()).inject({ url, headers: html });
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({ error: "not_found" });
});

test("HEAD answers like GET, for link checkers", async () => {
  const app = await start();
  for (const url of ["/", "/club"]) {
    expect((await app.inject({ method: "HEAD", url, headers: html })).statusCode, url).toBe(200);
  }
});

test("only a page request gets the page", async () => {
  const app = await start();
  expect((await app.inject({ url: "/club", headers: { accept: "application/json" } })).statusCode).toBe(404);
  expect((await app.inject({ method: "POST", url: "/club", headers: { ...html, origin: "https://game.example" } })).statusCode).toBe(404);
});

test("a server without the built site answers 404 and keeps running", async () => {
  const app = await start(join(webRoot, "missing"));
  expect((await app.inject({ url: "/", headers: html })).statusCode).toBe(404);
  expect((await app.inject("/api/health")).statusCode).toBe(200);
});
