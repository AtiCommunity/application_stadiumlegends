/** What players receive for coming back every day. */
import type pg from "pg";
import { expect, test } from "vitest";
import type { Progress, Shop } from "../src/api.ts";
import { FOODS, type Dish } from "../src/content/foods.ts";
import { ITEMS } from "../src/content/items.ts";
import { prizeCoins, WHEEL, type Prize } from "../src/game/daily.ts";
import { createRandom } from "../src/game/random.ts";
import { SETTINGS } from "../src/game/settings.ts";
import { SKILL_OF, STARTING_SKILLS } from "../src/game/skills.ts";
import { award } from "../src/progress/daily.ts";
import { changeState } from "../src/progress/player.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame } from "./helpers/game.ts";

async function guest(pool: pg.Pool) {
  const game = await startGame(pool);
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  // Matches pay too.
  await pool.query("DELETE FROM matches");
  const { rows: [{ id }] } = await pool.query("SELECT account_id::int AS id FROM players");
  return {
    game,
    read: async () => (await zoe.send("GET", "/api/progress")).json<Progress>(),
    spin: () => zoe.send("POST", "/api/daily/spin"),
    shop: async () => (await zoe.send("GET", "/api/shop")).json<Shop>(),
    /** As if the wheel had stopped there. */
    win: async (prize: Prize) => (await changeState(pool, id, game.clock.now, (state, client) => award(client, state, prize, createRandom(prize), game.clock.now)))!.result,
  };
}

test("seven days in a row, stars on the last two, then the first one again", () => withSchema(async (pool) => {
  const { game, spin } = await guest(pool);
  const gifts: NonNullable<Progress["daily"]>[] = [];
  for (let day = 0; day < 8; day++) {
    gifts.push((await spin()).json<Progress>().daily!);
    game.wait(1);
  }
  expect(gifts.map(({ day, bonus }) => [day, bonus])).toEqual([[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 1], [7, 2], [1, 0]]);
  for (const { part } of gifts) expect(WHEEL[part]).toBeDefined();
  const stars = gifts.reduce((sum, { bonus, stars = 0 }) => sum + bonus + stars, 0);
  const coins = gifts.reduce((sum, gift) => sum + (gift.coins ?? 0), Number(SETTINGS.startingCoins));
  expect((await pool.query("SELECT coins, stars FROM players")).rows).toEqual([{ coins, stars }]);
  const { rows } = await pool.query("SELECT coalesce(sum(amount) FILTER (WHERE currency = 'coins'), 0)::int AS coins, coalesce(sum(amount) FILTER (WHERE currency = 'stars'), 0)::int AS stars FROM ledger");
  expect(rows).toEqual([{ coins, stars }]);
}));

test("a visit gives nothing and says that a spin waits, once a day", () => withSchema(async (pool) => {
  const { game, read, spin } = await guest(pool);
  expect(await read()).toMatchObject({ waiting: false, spin: { day: 1, ready: true }, daily: null, coins: 100 });
  expect((await spin()).json()).toMatchObject({ spin: { day: 1, ready: false }, daily: { day: 1 } });
  const after = await read();
  expect(after).toMatchObject({ spin: { day: 1, ready: false }, daily: null });
  const again = await spin();
  expect([again.statusCode, again.json()]).toEqual([409, { error: "already_spun" }]);
  expect(await read()).toMatchObject({ coins: after.coins, stars: after.stars, skills: after.skills });
  game.wait(1);
  expect(await read()).toMatchObject({ spin: { day: 2, ready: true } });
}));

test("two tabs at once: one spin", () => withSchema(async (pool) => {
  const { spin } = await guest(pool);
  const answers = await Promise.all([spin(), spin(), spin()]);
  expect(answers.map(({ statusCode }) => statusCode).sort()).toEqual([200, 409, 409]);
}));

test("the day changes at 04:00 in Paris, and a missed day starts again", () => withSchema(async (pool) => {
  const { game, spin, read } = await guest(pool);
  game.clock.now = new Date("2027-01-05T02:59:00Z");
  expect((await spin()).json()).toMatchObject({ daily: { day: 1 } });
  game.clock.now = new Date("2027-01-05T03:01:00Z");
  expect((await spin()).json()).toMatchObject({ daily: { day: 2 } });
  game.wait(2);
  expect((await read()).spin).toEqual({ day: 1, ready: true });
}));

test("coins, a star and popularity", () => withSchema(async (pool) => {
  const { read, win } = await guest(pool);
  for (const prize of ["coins", "purse", "star", "popularity"] as const) await win(prize);
  expect(await read()).toMatchObject({ coins: 100 + prizeCoins("coins", 1) + prizeCoins("purse", 1), stars: 1, popularity: { points: SETTINGS.daily.popularity } });
}));

test("a dish of the player's level: its points stay, and the next ones cost the same", () => withSchema(async (pool) => {
  const { read, shop, win } = await guest(pool);
  const dish = FOODS[(await win("dish")).food!] as Dish;
  expect(dish).toMatchObject({ kind: "dish", level: 1 });
  expect((await read()).skills).toEqual({ ...STARTING_SKILLS, [SKILL_OF.forward[dish.trait]]: 11 });
  expect((await shop()).eaten).toEqual({});
}));

test("a drink never replaces one under way: the fourth makes one of the three last longer", () => withSchema(async (pool) => {
  const { game, shop, win } = await guest(pool);
  for (let drink = 0; drink < 3; drink++) await win("drink");
  const { drinks } = await shop();
  expect(new Set(drinks.map(({ id }) => FOODS[id]!.kind))).toEqual(new Set(["match", "pay", "speed"]));
  const { food } = await win("drink");
  const days = (until: string) => (Date.parse(until) - game.clock.now.getTime()) / 86_400_000;
  expect((await shop()).drinks.map(({ id, until }) => [id, days(until)])).toEqual(drinks.map(({ id }) => [id, id === food ? 14 : 7]));
}));

test("an item goes to the locker. Who owns them all gets what it is worth", () => withSchema(async (pool) => {
  const { shop, win } = await guest(pool);
  const { item } = await win("item");
  expect(ITEMS[item!]).toMatchObject({ level: 1 });
  const { item: rare } = await win("legendary");
  expect(ITEMS[rare!]!.rarity).toBe("legendary");
  const { owned, items } = await shop();
  expect(owned.map((own) => own.item).sort()).toEqual([item, rare].sort());
  expect(items).not.toContain(item);
  await pool.query("INSERT INTO owned_items (account_id, item, bought_at) SELECT account_id, unnest($1::text[]), now() FROM players ON CONFLICT DO NOTHING", [Object.keys(ITEMS)]);
  expect(await win("item")).toEqual({ coins: prizeCoins("purse", 1) });
  expect(await win("legendary")).toEqual({ stars: SETTINGS.gear.legendaryStars });
}));
