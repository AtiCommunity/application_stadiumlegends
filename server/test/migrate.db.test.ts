import { readdirSync, readFileSync } from "node:fs";
import type pg from "pg";
import { expect, test } from "vitest";
import { ConfigError } from "../src/config.ts";
import { migrate } from "../src/db/migrate.ts";
import { transaction } from "../src/db/pool.ts";
import { SKILL_OF, talentPoints, type Skills } from "../src/game/skills.ts";
import { POSITIONS, type Position } from "../src/look.ts";
import { withSchema } from "./helpers/db.ts";

const files = readdirSync(new URL("../src/db/migrations/", import.meta.url)).sort();
const sql = (file: string) => readFileSync(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8");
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

test("clubs keep their bonus when upgrades go from 20 levels to 100", () =>
  withSchema(async (pool) => {
    const name = "020_hundred_levels.sql";
    for (const file of files.filter((other) => other < name)) await pool.query(sql(file));
    await pool.query("UPDATE clubs SET stadium = 20, coach = 3 WHERE id = 1");
    await pool.query(sql(name));
    expect((await pool.query("SELECT stadium, coach, manager FROM clubs WHERE id = 1")).rows).toEqual([{ stadium: 80, coach: 12, manager: 0 }]);
    await pool.query("UPDATE clubs SET stadium = 100");
    await expect(pool.query("UPDATE clubs SET stadium = 101")).rejects.toThrow("clubs_stadium_check");
  }));

test("players keep their talent when each position gets its own skills", () =>
  withSchema(async (pool) => {
    const name = "031_position_skills.sql";
    for (const file of files.filter((other) => other < name)) await pool.query(sql(file));
    const old = { shooting: 11, passing: 22, tackling: 33, reflexes: 44, stamina: 55 };
    const weights = { goalkeeper: [5, 10, 15, 50, 20], defender: [5, 15, 45, 15, 20], midfielder: [15, 40, 15, 5, 25], forward: [50, 15, 5, 10, 20] };
    for (const position of POSITIONS) {
      await pool.query(
        `WITH a AS (INSERT INTO accounts (created_at, last_seen_at) VALUES (now(), now()) RETURNING id),
           p AS (INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, energy_at,
             shooting, passing, tackling, reflexes, stamina, training_last, skill_parts, eaten)
             SELECT id, $1, $1, $1, '{}', now(), 0, 0, 0, '', now(), 11, 22, 33, 44, 55, 'passing', '{"reflexes": 500, "stamina": 1}', '{"tackling": 3}' FROM a)
         INSERT INTO activities (account_id, kind, subject, coins, started_at, ends_at, points) SELECT id, 'training', 'tackling', 0, now(), now(), 1000 FROM a`, [position]);
    }
    await pool.query(sql(name));
    const { rows } = await pool.query<Skills & { position: Position; training_last: string; skill_parts: object; eaten: object; subject: string }>(
      "SELECT p.*, subject FROM players p JOIN activities USING (account_id) ORDER BY p.account_id");
    for (const row of rows) {
      const { vision, duel, speed } = SKILL_OF[row.position];
      expect(talentPoints(row, row.position)).toBe(Object.values(old).reduce((sum, points, index) => sum + points * weights[row.position][index]!, 0));
      expect(row).toMatchObject({ training_last: vision, skill_parts: { [speed]: 500, stamina: 1 }, eaten: { [duel]: 3 }, subject: duel });
    }
    expect(rows.map(({ position }) => position)).toEqual(POSITIONS);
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
