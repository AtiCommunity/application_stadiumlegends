import { readdirSync, readFileSync } from "node:fs";
import type pg from "pg";
import { ConfigError } from "../config.ts";
import { transaction } from "./pool.ts";

const DIRECTORY = new URL("migrations/", import.meta.url);
/** Arbitrary number, the same for every server of the game. */
const LOCK = 727_002;

/** Applies each SQL file once, even when two servers start together. */
export async function migrate(pool: pg.Pool): Promise<void> {
  await transaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK]);
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)");
    const { rows } = await client.query<{ name: string }>("SELECT name FROM schema_migrations");
    const done = new Set(rows.map((row) => row.name));
    const files = readdirSync(DIRECTORY).filter((file) => file.endsWith(".sql")).sort();
    const unknown = [...done].filter((name) => !files.includes(name));
    if (unknown.length > 0) {
      throw new ConfigError(`the database comes from a newer version of the game (${unknown.join(", ")})`);
    }
    for (const name of files) {
      if (done.has(name)) continue;
      await client.query(readFileSync(new URL(name, DIRECTORY), "utf8"));
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
    }
  });
}
