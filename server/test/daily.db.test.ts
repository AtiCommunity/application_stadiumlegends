/** What players receive for coming back every day. */
import type pg from "pg";
import { expect, test } from "vitest";
import type { Progress, Shop } from "../src/api.ts";
import { FOODS } from "../src/content/foods.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame } from "./helpers/game.ts";

async function guest(pool: pg.Pool) {
  const game = await startGame(pool);
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  // Matches pay too.
  await pool.query("DELETE FROM matches");
  return {
    game,
    zoe,
    read: async () => (await zoe.send("GET", "/api/progress")).json<Progress>(),
    visit: async () => (await zoe.send("POST", "/api/progress/visit")).json<Progress>(),
    food: async () => (await zoe.send("GET", "/api/shop")).json<Shop>().food,
  };
}

test("seven days in a row, then the first one again", () => withSchema(async (pool) => {
  const { game, visit } = await guest(pool);
  const gifts: Progress["daily"][] = [];
  for (let day = 0; day < 8; day++) {
    gifts.push((await visit()).daily);
    game.wait(1);
  }
  expect(gifts).toMatchObject([
    { day: 1, coins: 25 }, { day: 2, coins: 50 }, { day: 3, coins: 75 }, { day: 4, coins: 100 },
    { day: 5, food: expect.any(String) }, { day: 6, stars: 1 }, { day: 7, stars: 2 }, { day: 1, coins: 25 },
  ]);
  const { rows } = await pool.query("SELECT currency, sum(amount)::int AS total FROM ledger GROUP BY currency ORDER BY currency");
  expect(rows).toEqual([{ currency: "coins", total: 375 }, { currency: "stars", total: 3 }]);
  expect((await pool.query("SELECT coins, stars FROM players")).rows).toEqual([{ coins: 375, stars: 3 }]);
}));

test("reading gives nothing, and says that something is waiting", () => withSchema(async (pool) => {
  const { game, read, visit } = await guest(pool);
  expect(await read()).toMatchObject({ waiting: true, daily: null, coins: 100 });
  expect(await visit()).toMatchObject({ waiting: false, daily: { day: 1 }, coins: 125 });
  expect(await read()).toMatchObject({ waiting: false, daily: null, coins: 125 });
  expect(await visit()).toMatchObject({ waiting: false, daily: null, coins: 125 });
  game.wait(1);
  expect(await read()).toMatchObject({ waiting: true });
}));

test("two tabs at once: one reward", () => withSchema(async (pool) => {
  const { visit } = await guest(pool);
  const answers = await Promise.all([visit(), visit(), visit()]);
  expect(answers.filter(({ daily }) => daily)).toHaveLength(1);
  expect(answers.map(({ coins }) => coins)).toEqual([125, 125, 125]);
}));

test("the day changes at 04:00 in Paris, and a missed day starts again", () => withSchema(async (pool) => {
  const { game, visit } = await guest(pool);
  game.clock.now = new Date("2027-01-05T02:59:00Z");
  expect((await visit()).daily).toMatchObject({ day: 1 });
  game.clock.now = new Date("2027-01-05T03:01:00Z");
  expect((await visit()).daily).toMatchObject({ day: 2 });
  game.wait(2);
  expect((await visit()).daily).toMatchObject({ day: 1 });
}));

test("the food of the fifth day is one the player may buy, and is eaten at once", () => withSchema(async (pool) => {
  const { game, visit, food } = await guest(pool);
  await pool.query("UPDATE players SET visit_day = '2027-01-03', visit_streak = 4");
  const { daily } = await visit();
  expect(FOODS[daily!.food!]!.level).toBe(1);
  expect(await food()).toEqual({ id: daily!.food, until: new Date(game.clock.now.getTime() + 86_400_000).toISOString() });
}));

test("a food under way lasts a day longer instead", () => withSchema(async (pool) => {
  const { visit, food } = await guest(pool);
  await pool.query("UPDATE players SET visit_day = '2027-01-03', visit_streak = 4, food = 'volcano-curry', food_until = '2027-01-04T20:00:00Z'");
  expect((await visit()).daily).toEqual({ day: 5, food: "volcano-curry" });
  expect(await food()).toEqual({ id: "volcano-curry", until: "2027-01-05T20:00:00.000Z" });
}));
