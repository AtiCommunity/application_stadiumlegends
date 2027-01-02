/** A star for some energy. */
import type pg from "pg";
import { expect, test } from "vitest";
import type { Progress } from "../src/api.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame, train } from "./helpers/game.ts";

async function tired(pool: pg.Pool, stars: number) {
  const game = await startGame(pool);
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  await pool.query("UPDATE players SET energy = 10, energy_day = '2027-01-04', stars = $1", [stars]);
  return { game, zoe, visit: () => zoe.send("POST", "/api/physio") };
}

test("a star gives 25 energy, ten times a day, even during a training", () => withSchema(async (pool) => {
  const { game, zoe, visit } = await tired(pool, 5);
  await train(pool, zoe, "shooting");
  expect((await visit()).json<Progress>()).toMatchObject({ energy: 25, stars: 4, physioVisits: 1, activity: { kind: "training" } });
  expect((await visit()).json<Progress>()).toMatchObject({ energy: 50, stars: 3, physioVisits: 2 });
  await pool.query("UPDATE players SET physio_visits = 9");
  expect((await visit()).json<Progress>()).toMatchObject({ energy: 75, stars: 2, physioVisits: 10 });
  const last = await visit();
  expect([last.statusCode, last.json()]).toEqual([409, { error: "physio_closed" }]);
  expect((await pool.query("SELECT amount FROM ledger WHERE currency = 'stars' AND reason = 'physio'")).rows).toEqual([{ amount: -1 }, { amount: -1 }, { amount: -1 }]);
  game.wait(1);
  expect((await zoe.send("GET", "/api/progress")).json<Progress>()).toMatchObject({ energy: 100, stars: 2, physioVisits: 0 });
  const fresh = await visit();
  expect([fresh.statusCode, fresh.json()]).toEqual([409, { error: "too_fresh" }]);
}));

test("two requests at once with a single star: one visit", () => withSchema(async (pool) => {
  const { visit } = await tired(pool, 1);
  const answers = await Promise.all([visit(), visit()]);
  expect(answers.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 409]);
  expect((await pool.query("SELECT energy, stars, physio_visits FROM players")).rows).toEqual([{ energy: 35, stars: 0, physio_visits: 1 }]);
}));
