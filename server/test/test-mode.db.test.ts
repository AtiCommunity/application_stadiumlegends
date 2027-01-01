import { randomBytes } from "node:crypto";
import type pg from "pg";
import { expect, test } from "vitest";
import type { Me, Progress, Shop } from "../src/api.ts";
import { migrate } from "../src/db/migrate.ts";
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
  const read = async () => (await zoe.send("GET", "/api/progress")).json<Progress>();
  const shop = async () => (await zoe.send("GET", "/api/shop")).json<Shop>();
  return { zoe, use, read, shop };
}

test("outside the test mode, there is no shortcut and nothing mentions it", () => withSchema(async (pool) => {
  const { zoe, use } = await guest(pool, false);
  expect((await use("coins")).statusCode).toBe(404);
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
  const { use, read } = await guest(pool);
  await use("coins");
  expect((await read()).coins).toBe(1100);
  expect((await pool.query("SELECT sum(amount)::int AS total FROM ledger")).rows).toEqual([{ total: 1100 }]);
}));

test("popularity climbs one level at a time and stops at the last", () => withSchema(async (pool) => {
  const { use, read } = await guest(pool);
  await use("popularity");
  expect((await read()).popularity).toEqual({ level: 2, points: 20, next: 60 });
  for (let time = 0; time < 9; time++) await use("popularity");
  expect((await read()).popularity).toEqual({ level: 10, points: 1100, next: null });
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
    expect(items).toHaveLength(6);
    days.add(items.join());
  }
  expect(days.size).toBeGreaterThan(1);
}));

test("a match can be played at once, and lasts a minute", () => withSchema(async (pool) => {
  const { use, read } = await guest(pool);
  expect((await use("match")).statusCode).toBe(204);
  const { match } = await read();
  expect(match).toMatchObject({ endsAt: "2027-01-04T12:01:00.000Z", settled: false });
  expect((await pool.query("SELECT kind FROM matches WHERE id = $1", [match!.id])).rows).toEqual([{ kind: "friendly" }]);
}));

test("an unknown shortcut and a visitor without a player are refused", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true });
  const visitor = game.browser();
  expect((await visitor.send("POST", "/api/test", { action: "win" })).statusCode).toBe(400);
  expect((await visitor.send("POST", "/api/test", { action: "coins" })).statusCode).toBe(401);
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
