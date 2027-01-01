import { randomBytes } from "node:crypto";
import type pg from "pg";
import { createPool } from "../../src/db/pool.ts";

/** Runs `work` on a fresh, empty schema, dropped afterwards. */
export async function withSchema(work: (pool: pg.Pool) => Promise<void>): Promise<void> {
  const url = process.env["TEST_DATABASE_URL"];
  if (!url) throw new Error("TEST_DATABASE_URL is missing: database tests need a PostgreSQL server");
  const schema = `t_${randomBytes(6).toString("hex")}`;
  const admin = createPool(url);
  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = createPool(url, schema);
    try {
      await work(pool);
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    }
  } finally {
    await admin.end();
  }
}
