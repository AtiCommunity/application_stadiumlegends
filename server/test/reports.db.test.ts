import type pg from "pg";
import { expect, test } from "vitest";
import type { Chat } from "../src/api.ts";
import { deleteOldReports } from "../src/moderation/reports.ts";
import { type Browser, clubOf, code, found, guest, join, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

const report = (browser: Browser, body: object) => browser.send("POST", "/api/reports", body);
const aPlayer = (name: string, reason = "offensive") => ({ kind: "player", name, reason });
const aClub = (id: number, reason = "real") => ({ kind: "club", id, reason });
const reports = async (pool: pg.Pool) =>
  (await pool.query("SELECT kind, name, reason, closed_at IS NULL AS open FROM reports ORDER BY id")).rows;

async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  const [ana, zoe] = [await member(game, pool, "Ana"), await member(game, pool, "Zoé")];
  await pool.query("UPDATE players SET coins = 5000");
  return { game, ana, zoe };
}

test("a player and a club are reported with the name they have", () => withSchema(async (pool) => {
  const { ana, zoe } = await ready(pool);
  await found(zoe, "Squirrel Rovers");
  // However the nickname is written.
  expect((await report(ana, aPlayer("zoe", "pretends"))).statusCode).toBe(204);
  expect((await report(ana, aClub((await clubOf(zoe)).id))).statusCode).toBe(204);
  await pool.query("UPDATE players SET nickname = 'Player 1' WHERE nickname = 'Zoé'");
  expect(await reports(pool)).toEqual([
    { kind: "player", name: "Zoé", reason: "pretends", open: true },
    { kind: "club", name: "Squirrel Rovers", reason: "real", open: true },
  ]);
}));

test("the same report twice counts once, until someone has read it", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  for (const reason of ["offensive", "real"]) expect((await report(ana, aPlayer("Zoé", reason))).statusCode).toBe(204);
  expect(await reports(pool)).toHaveLength(1);
  await report(await guest(game, "Bob"), aPlayer("Zoé"));
  expect(await reports(pool)).toHaveLength(2);
  await pool.query("UPDATE reports SET closed_at = now()");
  await report(ana, aPlayer("Zoé"));
  expect(await reports(pool)).toHaveLength(3);
}));

test("ten reports a day, and the next ones the day after", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  for (let index = 1; index <= 11; index++) await guest(game, `Number ${index}`);
  for (let index = 1; index <= 10; index++) expect((await report(ana, aPlayer(`Number ${index}`))).statusCode).toBe(204);
  expect(code(await report(ana, aPlayer("Number 11")))).toEqual([409, "too_many_reports"]);
  // Already reported: nothing new, so nothing to refuse.
  expect((await report(ana, aPlayer("Number 1"))).statusCode).toBe(204);
  game.wait(1);
  expect((await report(ana, aPlayer("Number 11"))).statusCode).toBe(204);
}));

test("simultaneous reports do not go over the limit", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  for (let index = 1; index <= 12; index++) await guest(game, `Number ${index}`);
  await Promise.all(Array.from({ length: 12 }, (_, index) => report(ana, aPlayer(`Number ${index + 1}`))));
  expect(await reports(pool)).toHaveLength(10);
}));

test("nobody reports themselves, their own club nor a club run by the game", () => withSchema(async (pool) => {
  const { ana, zoe } = await ready(pool);
  const game = await clubOf(ana);
  await found(zoe, "Squirrel Rovers");
  expect(code(await report(ana, aPlayer("Ana")))).toEqual([409, "not_reportable"]);
  expect(code(await report(zoe, aClub((await clubOf(zoe)).id)))).toEqual([409, "not_reportable"]);
  expect(code(await report(zoe, aClub(game.id)))).toEqual([409, "not_reportable"]);
  expect(await reports(pool)).toEqual([]);
}));

test("an unknown target is a 404, and anything else a 400", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  expect(code(await report(ana, aPlayer("Nobody")))).toEqual([404, "not_found"]);
  expect(code(await report(ana, aClub(999_999)))).toEqual([404, "not_found"]);
  for (const body of [aPlayer("Zoé", "ugly"), { kind: "player", reason: "real" }, { kind: "club", reason: "real" }, { kind: "club", name: "Zoé", reason: "real" }, { ...aPlayer("Zoé"), id: 1 }, aClub(1.5), aClub(1e300)]) {
    expect((await report(ana, body)).statusCode, JSON.stringify(body)).toBe(400);
  }
  expect((await report(game.browser(), aPlayer("Zoé"))).statusCode).toBe(401);
}));

test("a closed report is deleted after 90 days, an open one waits", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  const bob = await guest(game, "Bob");
  await report(ana, aPlayer("Zoé"));
  await report(bob, aPlayer("Ana"));
  await pool.query("UPDATE reports SET closed_at = $1 WHERE name = 'Zoé'", [game.clock.now]);
  game.wait(89);
  await deleteOldReports(pool, game.clock.now);
  expect(await reports(pool)).toHaveLength(2);
  game.wait(2);
  await deleteOldReports(pool, game.clock.now);
  expect(await reports(pool)).toEqual([{ kind: "player", name: "Ana", reason: "offensive", open: true }]);
}));

test("a report outlives both the one who reports and the one reported", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  const bob = await guest(game, "Bob");
  await report(bob, aPlayer("Ana"));
  await report(ana, aPlayer("Bob"));
  expect((await bob.send("DELETE", "/api/account", {})).statusCode).toBe(204);
  expect(await reports(pool)).toHaveLength(2);
}));

test("a message is reported by those who read it, except its author, and keeps its text", () => withSchema(async (pool) => {
  const { game, ana, zoe } = await ready(pool);
  await found(zoe, "Squirrel Rovers");
  const { id } = await clubOf(zoe);
  const bob = await member(game, pool, "Bob");
  await join(bob, id);
  const { messages: [message] } = (await bob.send("POST", `/api/clubs/${id}/messages`, { text: "You play like a cone" })).json<Chat>();
  const aMessage = { kind: "message", id: message!.id, reason: "offensive" };
  expect(code(await report(ana, aMessage))).toEqual([404, "not_found"]);
  expect(code(await report(bob, aMessage))).toEqual([409, "not_reportable"]);
  for (let time = 0; time < 2; time++) expect((await report(zoe, aMessage)).statusCode).toBe(204);
  await bob.send("DELETE", `/api/clubs/${id}/messages/${message!.id}`);
  expect((await pool.query("SELECT kind, name, message FROM reports")).rows).toEqual([{ kind: "message", name: "Bob", message: "You play like a cone" }]);
}));
