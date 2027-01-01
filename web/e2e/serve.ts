/** The real server with the built site, without a database: every query answers no row. */
import { fileURLToPath } from "node:url";
import type pg from "pg";
import { buildApp } from "../../server/src/app.ts";

const app = await buildApp({
  config: { databaseUrl: "postgres://unused", baseUrl: "http://127.0.0.1:4173", port: 4173, mail: null, legal: { host: null, publisher: null, contact: null }, testMode: false },
  pool: { query: async () => ({ rows: [] }) } as unknown as pg.Pool,
  now: () => new Date(),
  webRoot: fileURLToPath(new URL("../dist/", import.meta.url)),
  logStream: { write: () => {} },
});
await app.listen({ host: "127.0.0.1", port: 4173 });
