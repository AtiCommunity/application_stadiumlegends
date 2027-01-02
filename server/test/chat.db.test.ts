import type pg from "pg";
import { expect, test } from "vitest";
import type { Chat, Progress } from "../src/api.ts";
import { deleteOldMessages } from "../src/clubs/chat.ts";
import { type Browser, clubOf, code, found, guest, join, leave, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

/** Ana presides over a club that Zoé has joined. Bob is elsewhere. */
async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  const [ana, zoe, bob] = [await member(game, pool, "Ana"), await member(game, pool, "Zoé"), await member(game, pool, "Bob")];
  await found(ana, "Squirrel Rovers");
  const { id } = await clubOf(ana);
  await join(zoe, id);
  const address = `/api/clubs/${id}/messages`;
  return {
    game, ana, zoe, bob, id, address,
    say: (browser: Browser, text: string) => browser.send("POST", address, { text }),
    read: async (browser: Browser) => (await browser.send("GET", address)).json<Chat>().messages,
    remove: (browser: Browser, message: number) => browser.send("DELETE", `${address}/${message}`),
  };
}

test("members read what the others write, the latest last", () => withSchema(async (pool) => {
  const { game, ana, zoe, say, read } = await ready(pool);
  expect(await read(ana)).toEqual([]);
  expect((await say(ana, "  Who took\nmy   boots? ")).statusCode).toBe(200);
  const answer = (await say(zoe, "The goat 🐐")).json<Chat>();
  const at = game.clock.now.toISOString();
  expect(answer.messages).toEqual([
    { id: expect.any(Number), at, nickname: "Ana", text: "Who took my boots?", yours: false, removable: false },
    { id: expect.any(Number), at, nickname: "Zoé", text: "The goat 🐐", yours: true, removable: true },
  ]);
  expect((await read(ana)).map(({ yours, removable }) => [yours, removable])).toEqual([[true, true], [false, true]]);
}));

test("the members of a club run by the game talk too, even without an account", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const ana = await guest(game, "Ana");
  const { id } = await clubOf(ana);
  expect((await ana.send("POST", `/api/clubs/${id}/messages`, { text: "Anyone here?" })).json<Chat>().messages).toHaveLength(1);
}));

test("nobody else reads, writes or removes, and those who left no longer do", () => withSchema(async (pool) => {
  const { game, ana, zoe, bob, say, address, read, remove } = await ready(pool);
  await say(ana, "Secret tactics");
  const [message] = await read(ana);
  const refused = async (browser: Browser) => {
    for (const answer of [await browser.send("GET", address), await say(browser, "Hello"), await remove(browser, message!.id)]) {
      expect(code(answer)).toEqual([404, "not_found"]);
    }
  };
  await refused(bob);
  await leave(zoe);
  await refused(zoe);
  expect((await game.browser().send("GET", address)).statusCode).toBe(401);
  expect(await read(ana)).toHaveLength(1);
}));

test("one's own message is removed by its author, any message by the president and the captains", () => withSchema(async (pool) => {
  const { ana, zoe, say, read, remove } = await ready(pool);
  await say(ana, "One");
  await say(zoe, "Two");
  await say(zoe, "Three");
  const [one, two, three] = await read(ana);
  expect(code(await remove(zoe, one!.id))).toEqual([409, "not_allowed"]);
  expect((await remove(zoe, two!.id)).json<Chat>().messages).toHaveLength(2);
  expect((await remove(ana, three!.id)).json<Chat>().messages).toHaveLength(1);
  // Already removed by someone else: what was wanted is done.
  expect((await remove(ana, three!.id)).statusCode).toBe(200);
  await pool.query("UPDATE club_members SET role = 'captain' WHERE account_id = (SELECT account_id FROM players WHERE nickname = 'Zoé')");
  expect((await remove(zoe, one!.id)).json<Chat>().messages).toEqual([]);
}));

test("a message of another club cannot be removed through one's own", () => withSchema(async (pool) => {
  const { ana, bob, say, read, remove } = await ready(pool);
  await say(ana, "Mine");
  const [message] = await read(ana);
  await pool.query("UPDATE players SET coins = 5000");
  await found(bob, "Badger United");
  const { id } = await clubOf(bob);
  expect((await bob.send("DELETE", `/api/clubs/${id}/messages/${message!.id}`)).statusCode).toBe(200);
  expect(await read(ana)).toHaveLength(1);
  expect(code(await remove(bob, message!.id))).toEqual([404, "not_found"]);
}));

test("empty, endless and insulting messages are refused", () => withSchema(async (pool) => {
  const { ana, say, read } = await ready(pool);
  for (const text of ["", " \n ", "\u200b"]) expect(code(await say(ana, text)), JSON.stringify(text)).toEqual([400, "message_empty"]);
  expect(code(await say(ana, "a".repeat(201)))).toEqual([400, "message_length"]);
  expect(code(await say(ana, "you wh0re"))).toEqual([400, "message_refused"]);
  expect((await ana.send("POST", `/api/clubs/${(await clubOf(ana)).id}/messages`, { text: 3 })).statusCode).toBe(400);
  expect(await read(ana)).toEqual([]);
  expect((await say(ana, "🐐".repeat(200))).statusCode).toBe(200);
}));

test("ten messages a minute, even all at once", () => withSchema(async (pool) => {
  const { game, ana, zoe, say, read } = await ready(pool);
  await Promise.all(Array.from({ length: 12 }, (_, index) => say(ana, `Goal ${index}`)));
  expect(await read(ana)).toHaveLength(10);
  expect(code(await say(ana, "Again"))).toEqual([409, "too_many_messages"]);
  expect((await say(zoe, "Calm down")).statusCode).toBe(200);
  game.clock.now = new Date(game.clock.now.getTime() + 61_000);
  expect((await say(ana, "Sorry")).statusCode).toBe(200);
}));

test("only the last fifty are shown, and each is deleted after 30 days", () => withSchema(async (pool) => {
  const { game, ana, read } = await ready(pool);
  await pool.query(
    `INSERT INTO club_messages (club_id, account_id, text, created_at)
     SELECT club_id, account_id, 'Message ' || n, $1 FROM club_members JOIN players USING (account_id), generate_series(1, 60) n WHERE nickname = 'Ana' ORDER BY n`, [game.clock.now]);
  const messages = await read(ana);
  expect([messages.length, messages[0]!.text, messages.at(-1)!.text]).toEqual([50, "Message 11", "Message 60"]);
  const later = (days: number) => new Date(game.clock.now.getTime() + days * 86_400_000);
  await deleteOldMessages(pool, later(29));
  expect(await read(ana)).toHaveLength(50);
  await deleteOldMessages(pool, later(31));
  expect(await read(ana)).toEqual([]);
}));

test("messages go with the account of their author", () => withSchema(async (pool) => {
  const { ana, zoe, say, read } = await ready(pool);
  await say(zoe, "Farewell");
  await pool.query("UPDATE accounts SET email = NULL, password_hash = NULL WHERE id = (SELECT account_id FROM players WHERE nickname = 'Zoé')");
  expect((await zoe.send("DELETE", "/api/account", {})).statusCode).toBe(204);
  expect(await read(ana)).toEqual([]);
}));

test("the progress says when a message waits, until the chat is read", () => withSchema(async (pool) => {
  const { ana, zoe, say, read } = await ready(pool);
  const news = async (browser: Browser) => { const { chat, requests } = (await browser.send("GET", "/api/progress")).json<Progress>().news; return { chat, requests }; };
  expect(await news(ana)).toEqual({ chat: false, requests: false });
  await say(zoe, "Anyone?");
  expect([await news(ana), await news(zoe)]).toEqual([{ chat: true, requests: false }, { chat: false, requests: false }]);
  await read(ana);
  expect(await news(ana)).toEqual({ chat: false, requests: false });
}));

test("the progress says when someone asks to come in, to those who may answer", () => withSchema(async (pool) => {
  const { ana, zoe, bob, id } = await ready(pool);
  await ana.send("PATCH", "/api/club", { open: false });
  await join(bob, id);
  const waits = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>().news.requests;
  expect([await waits(ana), await waits(zoe)]).toEqual([true, false]);
}));
