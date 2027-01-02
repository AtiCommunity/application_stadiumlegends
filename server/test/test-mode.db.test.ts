import { randomBytes } from "node:crypto";
import type pg from "pg";
import { expect, test } from "vitest";
import type { Me, Progress, Shop } from "../src/api.ts";
import { ITEMS } from "../src/content/items.ts";
import { migrate } from "../src/db/migrate.ts";
import { SETTINGS } from "../src/game/settings.ts";
import { checkTestMode } from "../src/test-mode.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame, train } from "./helpers/game.ts";

const latestMail = async (browser: ReturnType<Awaited<ReturnType<typeof startGame>>["browser"]>) => {
  const answer = await browser.send("GET", "/api/test/mail");
  return answer.json<{ link?: string; error?: string }>();
};

async function guest(pool: pg.Pool, testMode = true) {
  const game = await startGame(pool, { testMode });
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  const use = (action: string) => zoe.send("POST", "/api/test", { action });
  const gain = (kind: string, amount: number) => zoe.send("POST", "/api/test/gain", { gain: kind, amount });
  const read = async () => (await zoe.send("GET", "/api/progress")).json<Progress>();
  const shop = async () => (await zoe.send("GET", "/api/shop")).json<Shop>();
  return { zoe, use, gain, read, shop };
}

test("outside the test mode, there is no shortcut and nothing mentions it", () => withSchema(async (pool) => {
  const { zoe, use, gain } = await guest(pool, false);
  expect((await use("finish")).statusCode).toBe(404);
  expect((await gain("coins", 1000)).statusCode).toBe(404);
  expect((await zoe.send("GET", "/api/me")).json()).not.toHaveProperty("testMode");
}));

test("the site learns that it is in test mode", () => withSchema(async (pool) => {
  const { zoe } = await guest(pool);
  expect((await zoe.send("GET", "/api/me")).json<Me>().testMode).toBe(true);
}));

test("without a mail server, a guest signs up and finds a lost password again from the latest e-mail", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true, mail: false });
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  expect(await latestMail(zoe)).toEqual({ error: "no_mail" });

  const [first, second] = [randomBytes(8).toString("hex"), randomBytes(8).toString("hex")];
  const email = "zoe@mail.example";
  expect((await zoe.send("POST", "/api/account/sign-up", { email, password: first, locale: "en" })).statusCode).toBe(202);
  const confirm = (await latestMail(zoe)).link!;
  expect(confirm).toMatch(/^\/confirm#token=/);
  const token = confirm.split("=")[1]!;
  expect((await zoe.send("POST", "/api/account/confirm", { token })).statusCode).toBe(204);
  expect((await zoe.send("GET", "/api/me")).json()).toMatchObject({ account: "permanent", email });

  // On another device, without a player.
  const phone = game.browser();
  await phone.send("POST", "/api/account/forgot", { email, locale: "en" });
  const reset = (await latestMail(phone)).link!;
  expect(reset).toMatch(/^\/reset#token=/);
  expect((await phone.send("POST", "/api/account/reset", { token: reset.split("=")[1]!, password: second })).statusCode).toBe(204);
  expect((await phone.send("GET", "/api/me")).json()).toMatchObject({ account: "permanent", player: { nickname: "Zoé" } });
  expect(game.log()).not.toContain(token);
}));

test("the real game never shows its e-mails, and still needs a mail server", () => withSchema(async (pool) => {
  const game = await startGame(pool, { mail: false });
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  const password = randomBytes(8).toString("hex");
  expect((await zoe.send("POST", "/api/account/sign-up", { email: "zoe@mail.example", password, locale: "en" })).statusCode).toBe(503);
  expect((await zoe.send("GET", "/api/test/mail")).statusCode).toBe(404);
}));

test("finishing an activity gives its usual reward", () => withSchema(async (pool) => {
  const { zoe, use } = await guest(pool);
  await train(pool, zoe, "shooting");
  expect((await use("finish")).statusCode).toBe(204);
  expect((await zoe.send("POST", "/api/progress/collect")).json()).toMatchObject({
    activity: null, skills: { shooting: 15 }, reward: { kind: "training", skill: "shooting", points: 5 },
  });
  // Nothing under way: nothing happens.
  expect((await use("finish")).statusCode).toBe(204);
}));

test("coins are added, and the ledger knows", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("coins", 1000);
  expect((await read()).coins).toBe(1100);
  expect((await pool.query("SELECT sum(amount)::int AS total FROM ledger")).rows).toEqual([{ total: 1100 }]);
}));

test("popularity climbs one level at a time, past the tenth", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("popularity", 1);
  expect((await read()).popularity).toEqual({ level: 2, points: 20, next: 60 });
  for (let time = 0; time < 9; time++) await gain("popularity", 1);
  expect((await read()).popularity).toEqual({ level: 11, points: 1380, next: 1690 });
}));

test("a new day gives back the energy and fills the shop again", () => withSchema(async (pool) => {
  const { zoe, use, read, shop } = await guest(pool);
  await train(pool, zoe, "shooting");
  await use("day");
  expect((await read()).energy).toBe(100);
  // Drawn at random: several days cannot all show the same items.
  const days = new Set<string>();
  for (let day = 0; day < 8; day++) {
    await use("day");
    const { items } = await shop();
    expect(items).toHaveLength(8);
    days.add(items.join());
  }
  expect(days.size).toBeGreaterThan(1);
}));

test("a match can be played at once, and lasts two minutes", () => withSchema(async (pool) => {
  const { use, read } = await guest(pool);
  expect((await use("match")).statusCode).toBe(204);
  const { match } = await read();
  expect(match).toMatchObject({ endsAt: "2027-01-04T12:02:00.000Z", settled: false });
  expect((await pool.query("SELECT kind FROM matches WHERE id = $1", [match!.id])).rows).toEqual([{ kind: "friendly" }]);
}));

test("the energy is filled or emptied at once", () => withSchema(async (pool) => {
  const { use, read } = await guest(pool);
  await use("tired");
  expect((await read()).energy).toBe(0);
  await use("energy");
  expect((await read()).energy).toBe(100);
}));

test("the skills of the position go past 100, with the popularity that usually comes with them", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("form", 50);
  await gain("form", 50);
  // A talent of 550.
  expect(await read()).toMatchObject({ skills: { shooting: 110, stamina: 110 }, popularity: { level: 7 } });
  await gain("popularity", 10);
  await gain("form", 50);
  expect((await read()).popularity.level).toBe(17);
}));

test("skills can climb alone, without the popularity", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("skills", 5000);
  expect(await read()).toMatchObject({ skills: { shooting: 5010, stamina: 5010 }, popularity: { level: 1 } });
}));

test("repeated gains stop before what the database can hold", () => withSchema(async (pool) => {
  const { zoe, gain, read } = await guest(pool);
  for (const kind of ["coins", "stars", "form", "skills", "popularity"]) {
    for (let time = 0; time < 2; time++) expect((await gain(kind, 10_000_000)).statusCode).toBe(204);
  }
  await pool.query("UPDATE players SET coins = 1999999999");
  expect((await gain("coins", 10_000_000)).statusCode).toBe(204);
  expect((await gain("coins", 1)).statusCode).toBe(204);
  expect(await read()).toMatchObject({ coins: 2_000_000_000, skills: { shooting: 10_000_000 }, popularity: { level: 10_000 } });
  expect((await zoe.send("GET", "/api/shop")).statusCode).toBe(200);
}));

test("a gain needs a known kind and a whole, positive and reasonable amount", () => withSchema(async (pool) => {
  const { zoe, gain } = await guest(pool);
  for (const amount of [0, -5, 1.5, 10_000_001]) expect((await gain("coins", amount)).statusCode).toBe(400);
  expect((await gain("trophies", 1)).statusCode).toBe(400);
  expect((await zoe.send("POST", "/api/test/gain", { gain: "coins" })).statusCode).toBe(400);
}));

test("popularity climbs ten levels at once", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("popularity", 10);
  expect((await read()).popularity).toMatchObject({ level: 11, points: 1380 });
}));

test("the next visit brings the gift of the seventh day", () => withSchema(async (pool) => {
  const { zoe, use, read } = await guest(pool);
  await zoe.send("POST", "/api/progress/visit");
  await use("gift");
  expect((await zoe.send("POST", "/api/progress/visit")).statusCode).toBe(200);
  expect((await read()).stars).toBe(SETTINGS.daily.stars.at(-1));
}));

test("the shops get other items, and can be renewed for free again", () => withSchema(async (pool) => {
  const { zoe, use, gain, shop } = await guest(pool);
  await gain("popularity", 10);
  await zoe.send("POST", "/api/shop/renew", { counter: "gear" });
  const before = await shop();
  await use("shops");
  const after = await shop();
  expect(after.items).not.toEqual(before.items);
  expect(after.freeRenewal).toBe(true);
}));

test("legendary items come one after another until the player has them all", () => withSchema(async (pool) => {
  const { use, shop } = await guest(pool);
  const all = Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary");
  for (let time = 0; time <= all.length; time++) expect((await use("legendary")).statusCode).toBe(204);
  expect((await shop()).owned.map(({ item }) => item).toSorted()).toEqual(all.toSorted());
}));

test("the upgrades of the club climb by ten and stop at the last level", () => withSchema(async (pool) => {
  const { use } = await guest(pool);
  const levels = async () => (await pool.query("SELECT stadium, coach, manager FROM clubs JOIN club_members ON club_id = id")).rows;
  await use("club");
  expect(await levels()).toEqual([{ stadium: 10, coach: 10, manager: 10 }]);
  for (let time = 0; time < 10; time++) await use("club");
  expect(await levels()).toEqual([{ stadium: 100, coach: 100, manager: 100 }]);
}));

test("starting again brings back a new player, and the ledger still adds up", () => withSchema(async (pool) => {
  const { zoe, use, gain, read, shop } = await guest(pool);
  for (const kind of ["coins", "stars", "form", "popularity"]) expect((await gain(kind, 10)).statusCode).toBe(204);
  await use("legendary");
  expect((await read()).stars).toBe(10);
  await train(pool, zoe, "shooting");
  expect((await use("reset")).statusCode).toBe(204);
  expect(await read()).toMatchObject({ coins: 100, stars: 0, energy: 100, activity: null, skills: { shooting: 10 }, popularity: { level: 1, points: 0 } });
  expect((await shop()).owned).toEqual([]);
  expect((await pool.query("SELECT currency, sum(amount)::int AS total FROM ledger GROUP BY currency ORDER BY currency")).rows)
    .toEqual([{ currency: "coins", total: 100 }, { currency: "stars", total: 0 }]);
}));

test("an unknown shortcut and a visitor without a player are refused", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true });
  const visitor = game.browser();
  expect((await visitor.send("POST", "/api/test", { action: "win" })).statusCode).toBe(400);
  expect((await visitor.send("POST", "/api/test", { action: "finish" })).statusCode).toBe(401);
}));

test("a database never goes from the real game to the test mode, nor back", () => withSchema(async (pool) => {
  await migrate(pool);
  await checkTestMode(pool, false);
  await checkTestMode(pool, true);
  await checkTestMode(pool, true);
  await expect(checkTestMode(pool, false)).rejects.toThrow("TEST_MODE");
}));

test("a database that already has real players refuses the test mode", () => withSchema(async (pool) => {
  await guest(pool, false);
  await expect(checkTestMode(pool, true)).rejects.toThrow("real players");
}));
