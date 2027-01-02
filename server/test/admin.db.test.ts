import type pg from "pg";
import { expect, test } from "vitest";
import { hashPassword } from "../src/accounts/password.ts";
import { resetPassword } from "../src/accounts/permanent.ts";
import { createToken } from "../src/accounts/tokens.ts";
import type { Chat, Me } from "../src/api.ts";
import { deleteOldDecisions, runCommand } from "../src/moderation/admin.ts";
import { mailReports } from "../src/moderation/digest.ts";
import { addReport } from "../src/moderation/reports.ts";
import { type Browser, clubOf, code, CREST, found, guest, join, type Game, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  const [ana, zoe] = [await member(game, pool, "Ana"), await member(game, pool, "Zoé")];
  return { game, ana, zoe, run: (...args: string[]) => runCommand(pool, args, game.clock.now) };
}
const idOf = async (pool: pg.Pool, nickname: string) =>
  (await pool.query<{ account_id: number }>("SELECT account_id FROM players WHERE nickname = $1", [nickname])).rows[0]!.account_id;
const report = async (pool: pg.Pool, game: Game, from: string, name: string) =>
  addReport(pool, await idOf(pool, from), { kind: "player", name, reason: "offensive" }, game.clock.now);
const logged = async (pool: pg.Pool) => (await pool.query("SELECT command, target, detail FROM admin_log ORDER BY at, command")).rows;
const open = async (pool: pg.Pool) => (await pool.query("SELECT name FROM reports WHERE closed_at IS NULL")).rows.map(({ name }) => name);
const me = async (browser: Browser) => (await browser.send("GET", "/api/me")).json<Me>();

test("without a command, or with a wrong one, it says what it can do", () => withSchema(async (pool) => {
  const { run } = await ready(pool);
  const usage = await run();
  for (const command of ["reports", "dismiss", "delete-message", "rename-player", "clear-words", "rename-club", "clear-club-words", "suspend", "restore", "delete-guest"]) expect(usage).toContain(command);
  await expect(run("rename")).rejects.toThrow("suspend");
  await expect(run("suspend", "Zoé")).rejects.toThrow("suspend <nickname> <days>");
  await expect(run("restore", "Zoé", "please")).rejects.toThrow("restore <nickname>");
  expect(await logged(pool)).toEqual([]);
}));

test("reports are listed once per name, the most reported first, with the name of today", () => withSchema(async (pool) => {
  const { game, zoe, run } = await ready(pool);
  expect(await run("reports")).toBe("No open report.");
  await pool.query("UPDATE players SET coins = 5000");
  await found(zoe, "Squirrel Rovers");
  await addReport(pool, await idOf(pool, "Ana"), { kind: "club", id: (await clubOf(zoe)).id, reason: "real" }, game.clock.now);
  await guest(game, "Bob");
  for (const from of ["Ana", "Bob"]) await report(pool, game, from, "Zoé");
  await report(pool, game, "Ana", "Bob");
  await pool.query("UPDATE players SET nickname = 'Zoé 2', nickname_key = 'zoe2' WHERE nickname = 'Zoé'");
  await pool.query("DELETE FROM accounts WHERE id = (SELECT account_id FROM players WHERE nickname = 'Bob')");
  expect((await run("reports")).split("\n").slice(0, 3)).toEqual([
    "2  player \"Zoé\" (now \"Zoé 2\"): offensive 2. First on 2027-01-04",
    "1  club \"Squirrel Rovers\": real 1. First on 2027-01-04",
    "4  player \"Bob\" (gone): offensive 1. First on 2027-01-04",
  ]);
}));

test("what a reported player says about themselves is listed, then removed", () => withSchema(async (pool) => {
  const { game, run, zoe } = await ready(pool);
  await zoe.send("PATCH", "/api/player", { words: "Your goalkeeper smells of cheese" });
  await report(pool, game, "Ana", "Zoé");
  // Changing it after the report hides nothing.
  await zoe.send("PATCH", "/api/player", { words: "Peace" });
  expect((await run("reports")).split("\n").slice(0, 2)).toEqual(["1  player \"Zoé\": offensive 1. First on 2027-01-04", "     Says: Your goalkeeper smells of cheese"]);
  await run("clear-words", "Zoé");
  expect((await me(zoe)).player).not.toHaveProperty("words");
  expect(await open(pool)).toEqual([]);
  expect(await logged(pool)).toEqual([{ command: "clear-words", target: "Zoé", detail: null }]);
}));

test("what a reported club says about itself is listed, then removed", () => withSchema(async (pool) => {
  const { game, run, zoe } = await ready(pool);
  await pool.query("UPDATE players SET coins = 5000");
  await found(zoe, "Squirrel Rovers");
  await zoe.send("PATCH", "/api/club", { words: "We bite" });
  await addReport(pool, await idOf(pool, "Ana"), { kind: "club", id: (await clubOf(zoe)).id, reason: "offensive" }, game.clock.now);
  expect((await run("reports")).split("\n")[1]).toBe("     Says: We bite");
  await run("clear-club-words", "squirrel rovers");
  expect(await clubOf(zoe)).not.toHaveProperty("words");
  expect(await open(pool)).toEqual([]);
  await expect(run("clear-club-words", "Nobody FC")).rejects.toThrow("No club");
}));

test("dismissing closes every report about the same name", () => withSchema(async (pool) => {
  const { game, run } = await ready(pool);
  await guest(game, "Bob");
  for (const from of ["Ana", "Bob"]) await report(pool, game, from, "Zoé");
  await report(pool, game, "Ana", "Bob");
  expect(await run("dismiss", "1")).toContain("2");
  expect(await open(pool)).toEqual(["Bob"]);
  await expect(run("dismiss", "1")).rejects.toThrow("No open report");
  await expect(run("dismiss", "x")).rejects.toThrow("No open report");
  expect(await logged(pool)).toEqual([{ command: "dismiss", target: "player Zoé", detail: null }]);
}));

test("a player is renamed everywhere, and the reports about them are closed", () => withSchema(async (pool) => {
  const { game, ana, zoe, run } = await ready(pool);
  await report(pool, game, "Ana", "Zoé");
  await report(pool, game, "Zoé", "Ana");
  await run("rename-player", "zoe", "Nice Name");
  expect((await me(zoe)).player!.nickname).toBe("Nice Name");
  expect((await ana.send("GET", "/api/players/nice%20name")).statusCode).toBe(200);
  // The line-ups of the matches already played.
  const { rows } = await pool.query("SELECT home::text || away::text AS text FROM matches");
  expect(rows.filter(({ text }) => text.includes("Zoé"))).toEqual([]);
  expect(rows.filter(({ text }) => text.includes("Nice Name"))).toHaveLength(1);
  expect(await open(pool)).toEqual(["Ana"]);
  expect(await logged(pool)).toEqual([{ command: "rename-player", target: "Zoé", detail: "Nice Name" }]);
}));

test("a wrong new nickname changes nothing and says why", () => withSchema(async (pool) => {
  const { zoe, run } = await ready(pool);
  await expect(run("rename-player", "Nobody", "Nice Name")).rejects.toThrow("No player");
  await expect(run("rename-player", "Zoé", "ana")).rejects.toThrow("already taken");
  await expect(run("rename-player", "Zoé", "ab")).rejects.toThrow("length");
  await expect(run("rename-player", "Zoé", "Zo€")).rejects.toThrow("characters");
  expect((await me(zoe)).player!.nickname).toBe("Zoé");
  expect(await logged(pool)).toEqual([]);
}));

test("a club run by players is renamed, past matches and trophies included, one run by the game is not", () => withSchema(async (pool) => {
  const { game, ana, zoe, run } = await ready(pool);
  await pool.query("UPDATE players SET coins = 5000");
  await found(ana, "Mole Rovers");
  await found(zoe, "Squirrel Rovers");
  const { id } = await clubOf(zoe);
  const copy = { game: null, side: 1, name: "Squirrel Rovers", crest: CREST };
  await pool.query("UPDATE matches SET home_club = $1", [copy]);
  await pool.query("INSERT INTO seasons (starts_on, ended_at) VALUES ('2026-12-07', now())");
  await pool.query("INSERT INTO trophies (account_id, season_id, kind, club, stars) SELECT account_id, max(id), 'champion', $1, 1 FROM players, seasons GROUP BY account_id", [copy]);
  await pool.query("INSERT INTO season_results (season_id, level, division, rank, club, won, drawn, lost, scored, conceded) SELECT max(id), 1, 1, 1, $1, 0, 0, 0, 0, 0 FROM seasons", [copy]);
  await addReport(pool, await idOf(pool, "Ana"), { kind: "club", id, reason: "real" }, game.clock.now);
  await expect(run("rename-club", "Squirrel Rovers", "mole rovers")).rejects.toThrow("already taken");
  await expect(run("rename-club", "nap", "Other Name")).rejects.toThrow("No club run by players");
  await run("rename-club", "squirrel rovers", "Nice Club");
  expect((await clubOf(zoe)).name).toBe("Nice Club");
  for (const [table, column] of [["matches", "home_club"], ["trophies", "club"], ["season_results", "club"]]) {
    expect((await pool.query(`SELECT DISTINCT ${column}->>'name' AS name FROM ${table}`)).rows, table).toEqual([{ name: "Nice Club" }]);
  }
  expect(await open(pool)).toEqual([]);
}));

test("a suspended player only sees until when, and is out of the rankings", () => withSchema(async (pool) => {
  const { game, ana, zoe, run } = await ready(pool);
  await report(pool, game, "Ana", "Zoé");
  await run("suspend", "zoe", "3");
  const until = "2027-01-07T12:00:00.000Z";
  // A tab that was already open.
  expect(code(await zoe.send("POST", "/api/jobs", { job: "bench-warmer", hours: 1 }))).toEqual([403, "suspended"]);
  expect(code(await zoe.send("GET", "/api/progress"))).toEqual([403, "suspended"]);
  expect((await me(zoe)).suspendedUntil).toBe(until);
  expect((await me(ana)).suspendedUntil).toBeUndefined();
  expect((await (await ana.send("GET", "/api/players/zoe")).json()).rank).toBeNull();
  expect(await open(pool)).toEqual([]);
  // Even a visit does not make them active again.
  game.wait(1);
  await me(zoe);
  expect((await pool.query("SELECT last_seen_at < '2026-12-31' AS absent FROM accounts JOIN players ON id = account_id WHERE nickname = 'Zoé'")).rows).toEqual([{ absent: true }]);
  game.wait(2);
  expect((await me(zoe)).suspendedUntil).toBeUndefined();
  expect((await zoe.send("GET", "/api/progress")).statusCode).toBe(200);
  expect((await (await ana.send("GET", "/api/players/zoe")).json()).rank).not.toBeNull();
}));

test("the match under way of a suspended player ends, and is paid later", () => withSchema(async (pool) => {
  const { game, zoe, run } = await ready(pool);
  await run("suspend", "Zoé", "1");
  game.wait(1);
  const { coins } = (await zoe.send("POST", "/api/progress/collect")).json<{ coins: number }>();
  expect(coins).toBeGreaterThan(100);
}));

test("a new password does not bring a suspended player back into the line-ups", () => withSchema(async (pool) => {
  const { zoe, run, game } = await ready(pool);
  await run("suspend", "Zoé", "3");
  await pool.query("UPDATE accounts SET email = 'zoe@mail.example' WHERE id = $1", [await idOf(pool, "Zoé")]);
  await zoe.send("POST", "/api/account/forgot", { email: "zoe@mail.example", locale: "en" });
  expect((await zoe.send("POST", "/api/account/reset", { token: game.lastToken(), password: "onze joueurs" })).statusCode).toBe(204);
  expect((await me(zoe)).suspendedUntil).toBeDefined();
  expect((await pool.query("SELECT last_seen_at < '2026-12-31' AS absent FROM accounts WHERE email = 'zoe@mail.example'")).rows).toEqual([{ absent: true }]);
}));

test("a suspension is lifted at once, and refused for a guest or a wrong duration", () => withSchema(async (pool) => {
  const { game, zoe, run } = await ready(pool);
  await guest(game, "Bob");
  await expect(run("suspend", "Bob", "3")).rejects.toThrow("delete-guest");
  for (const days of ["0", "-1", "1.5", "many", "4000"]) await expect(run("suspend", "Zoé", days)).rejects.toThrow("days");
  await expect(run("restore", "Zoé")).rejects.toThrow("not suspended");
  await run("suspend", "Zoé", "30");
  await run("restore", "Zoé");
  expect((await zoe.send("GET", "/api/progress")).statusCode).toBe(200);
  expect((await pool.query("SELECT last_seen_at FROM accounts JOIN players ON id = account_id WHERE nickname = 'Zoé'")).rows).toEqual([{ last_seen_at: game.clock.now }]);
  expect(await logged(pool)).toEqual([
    { command: "restore", target: "Zoé", detail: null },
    { command: "suspend", target: "Zoé", detail: "until 2027-02-03" },
  ]);
}));

test("only a guest is deleted", () => withSchema(async (pool) => {
  const { game, run } = await ready(pool);
  const bob = await guest(game, "Bob");
  await report(pool, game, "Ana", "Bob");
  await expect(run("delete-guest", "Zoé")).rejects.toThrow("suspend");
  await run("delete-guest", "bob");
  expect((await me(bob)).player).toBeNull();
  expect(await open(pool)).toEqual([]);
  expect(await logged(pool)).toEqual([{ command: "delete-guest", target: "Bob", detail: null }]);
}));

test("a president suspended for a day keeps their club", () => withSchema(async (pool) => {
  const { closeEmptyClubs, appointSuccessors } = await import("../src/clubs/succession.ts");
  const { game, ana, zoe, run } = await ready(pool);
  await found(zoe, "Squirrel Rovers");
  const { id } = await clubOf(zoe);
  await run("suspend", "Zoé", "1");
  await closeEmptyClubs(pool, game.clock.now);
  expect((await clubOf(ana)).id).not.toBe(id);
  await join(ana, id);
  await appointSuccessors(pool, game.clock.now);
  expect((await clubOf(ana)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Zoé", "president"], ["Ana", "member"]]);
}));

test("one message a day at most tells about new reports, even with two servers", () => withSchema(async (pool) => {
  const { game } = await ready(pool);
  const send = () => mailReports(pool, { send: async (mail) => void game.mails.push(mail) }, "owner@game.example", game.clock.now);
  await send();
  expect(game.mails).toEqual([]);
  await report(pool, game, "Ana", "Zoé");
  await Promise.all([send(), send()]);
  expect(game.mails).toHaveLength(1);
  expect(game.mails[0]).toMatchObject({ to: "owner@game.example", text: expect.stringContaining("admin.ts reports") });
  await report(pool, game, "Zoé", "Ana");
  await send();
  expect(game.mails).toHaveLength(1);
  game.wait(1);
  await send();
  expect(game.mails).toHaveLength(2);
  // Nothing new since.
  game.wait(1);
  await send();
  expect(game.mails).toHaveLength(2);
}));

test("a message that could not leave is sent the next time", () => withSchema(async (pool) => {
  const { game } = await ready(pool);
  await report(pool, game, "Ana", "Zoé");
  await expect(mailReports(pool, { send: async () => Promise.reject(new Error("down")) }, "owner@game.example", game.clock.now)).rejects.toThrow("down");
  await mailReports(pool, { send: async (mail) => void game.mails.push(mail) }, "owner@game.example", game.clock.now);
  expect(game.mails).toHaveLength(1);
}));

test("a suspended player can still delete their account", () => withSchema(async (pool) => {
  const { zoe, run } = await ready(pool);
  await pool.query("UPDATE accounts SET password_hash = $1 WHERE id = $2", [await hashPassword("onze joueurs"), await idOf(pool, "Zoé")]);
  await run("suspend", "Zoé", "30");
  expect(code(await zoe.send("DELETE", "/api/account", { password: "douze joueurs" }))).toEqual([401, "wrong_credentials"]);
  expect((await zoe.send("DELETE", "/api/account", { password: "onze joueurs" })).statusCode).toBe(204);
  await expect(run("restore", "Zoé")).rejects.toThrow("No player");
}));

test("decisions are forgotten after a year", () => withSchema(async (pool) => {
  const { game, run } = await ready(pool);
  await run("suspend", "Zoé", "1");
  game.wait(364);
  await deleteOldDecisions(pool, game.clock.now);
  expect(await logged(pool)).toHaveLength(1);
  game.wait(2);
  await deleteOldDecisions(pool, game.clock.now);
  expect(await logged(pool)).toEqual([]);
}));

test("a new password does not end a suspension", () => withSchema(async (pool) => {
  const { game, run } = await ready(pool);
  await run("suspend", "Zoé", "3");
  const id = await idOf(pool, "Zoé");
  const token = await createToken(pool, { kind: "reset", accountId: id }, game.clock.now);
  expect(await resetPassword(pool, token, await hashPassword("onze joueurs"), game.clock.now)).not.toBeNull();
  expect((await pool.query("SELECT last_seen_at < '2026-12-31' AS absent FROM accounts WHERE id = $1", [id])).rows).toEqual([{ absent: true }]);
}));

/** Zoé wrote two messages in the club of Ana, who reported both. */
async function rude(pool: pg.Pool) {
  const all = await ready(pool);
  await found(all.ana, "Squirrel Rovers");
  const { id } = await clubOf(all.ana);
  await join(all.zoe, id);
  const address = `/api/clubs/${id}/messages`;
  for (const text of ["First insult", "Second insult"]) await all.zoe.send("POST", address, { text });
  const read = async () => (await all.ana.send("GET", address)).json<Chat>().messages;
  for (const message of await read()) await addReport(pool, await idOf(pool, "Ana"), { kind: "message", id: message.id, reason: "offensive" }, all.game.clock.now);
  return { ...all, read };
}

test("a reported message is listed with its text, then deleted or left there", () => withSchema(async (pool) => {
  const { game, run, read } = await rude(pool);
  expect((await run("reports")).split("\n").slice(0, 4)).toEqual([
    "1  message by \"Zoé\": offensive 1. First on 2027-01-04", "     First insult",
    "2  message by \"Zoé\": offensive 1. First on 2027-01-04", "     Second insult",
  ]);
  await run("delete-message", "1");
  await run("dismiss", "2");
  expect((await read()).map(({ text }) => text)).toEqual(["Second insult"]);
  expect(await open(pool)).toEqual([]);
  await expect(run("delete-message", "1")).rejects.toThrow("No open report");
  await report(pool, game, "Ana", "Zoé");
  await expect(run("delete-message", "3")).rejects.toThrow("not about a message");
  expect((await logged(pool)).map(({ command }) => command).sort()).toEqual(["delete-message", "dismiss"]);
}));

test("a suspension closes the reports about the messages of the player, a new nickname does not", () => withSchema(async (pool) => {
  const { run } = await rude(pool);
  await run("rename-player", "Zoé", "Nice Name");
  expect(await open(pool)).toHaveLength(2);
  expect(await run("reports")).toContain('by "Zoé" (now "Nice Name")');
  await run("suspend", "Nice Name", "7");
  expect(await open(pool)).toEqual([]);
}));
