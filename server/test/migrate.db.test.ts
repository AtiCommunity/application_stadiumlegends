import { readdirSync } from "node:fs";
import type pg from "pg";
import { expect, test } from "vitest";
import { ConfigError } from "../src/config.ts";
import { migrate } from "../src/db/migrate.ts";
import { transaction } from "../src/db/pool.ts";
import { withSchema } from "./helpers/db.ts";

const files = readdirSync(new URL("../src/db/migrations/", import.meta.url)).sort();
const applied = async (pool: pg.Pool) =>
  (await pool.query<{ name: string }>("SELECT name FROM schema_migrations ORDER BY name")).rows.map((row) => row.name);

test("applies every file once, in order", () =>
  withSchema(async (pool) => {
    await migrate(pool);
    expect(files).toContain("001_init.sql");
    expect(await applied(pool)).toEqual(files);
    await pool.query("INSERT INTO settings (key, value) VALUES ('kept', 'yes')");
    await migrate(pool);
    expect(await applied(pool)).toEqual(files);
    expect((await pool.query("SELECT value FROM settings")).rows).toEqual([{ value: "yes" }]);
  }));

test("two simultaneous starts apply each file once", () =>
  withSchema(async (pool) => {
    await Promise.all([migrate(pool), migrate(pool)]);
    expect(await applied(pool)).toEqual(files);
  }));

test("an unknown applied migration is refused", () =>
  withSchema(async (pool) => {
    await migrate(pool);
    await pool.query("INSERT INTO schema_migrations (name) VALUES ('999_future.sql')");
    await expect(migrate(pool)).rejects.toThrow(ConfigError);
  }));

test("a failed transaction leaves nothing behind", () =>
  withSchema(async (pool) => {
    await migrate(pool);
    const work = transaction(pool, async (client) => {
      await client.query("INSERT INTO settings (key, value) VALUES ('a', 'b')");
      throw new Error("stop");
    });
    await expect(work).rejects.toThrow("stop");
    expect((await pool.query("SELECT * FROM settings")).rows).toEqual([]);
  }));
