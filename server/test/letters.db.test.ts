import type pg from "pg";
import { expect, test } from "vitest";
import type { Letters, Progress } from "../src/api.ts";
import { SETTINGS } from "../src/game/settings.ts";
import { deleteOldLetters } from "../src/letters/letters.ts";
import { runCommand } from "../src/moderation/admin.ts";
import { type Browser, code, guest, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  const [ana, zoe, bob] = [await member(game, pool, "Ana"), await member(game, pool, "Zoé"), await member(game, pool, "Bob")];
  return { game, ana, zoe, bob };
}
const write = (browser: Browser, to: string, text = "Who took my boots?", subject = "Boots") => browser.send("POST", "/api/letters", { to, subject, text });
const box = async (browser: Browser) => (await browser.send("GET", "/api/letters")).json<Letters>();
const unread = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>().news.letters;

test("a letter arrives, is opened, then thrown away", () => withSchema(async (pool) => {
  const { game, ana, zoe, bob } = await ready(pool);
  expect((await write(ana, "zoe", "Hello\r\n\n\n\n you  there ", " The  goat ")).statusCode).toBe(204);
  await write(bob, "Zoé");
  const { letters } = await box(zoe);
  expect(letters).toEqual([
    expect.objectContaining({ from: "Bob", subject: "Boots" }),
    { id: expect.any(Number), at: game.clock.now.toISOString(), from: "Ana", subject: "The goat", text: "Hello\n\nyou there", read: false },
  ]);
  expect([await unread(zoe), await unread(ana)]).toEqual([2, 0]);
  const mine = `/api/letters/${letters[1]!.id}`;
  // Not for someone else.
  await bob.send("POST", `${mine}/read`);
  await bob.send("DELETE", mine);
  expect(await unread(zoe)).toBe(2);
  expect((await zoe.send("POST", `${mine}/read`)).json<Letters>().letters.map(({ read }) => read)).toEqual([false, true]);
  expect(await unread(zoe)).toBe(1);
  expect((await zoe.send("DELETE", mine)).json<Letters>().letters).toHaveLength(1);
}));

test("what cannot be sent says why", () => withSchema(async (pool) => {
  const { game, ana, zoe } = await ready(pool);
  expect(code(await write(ana, "Nobody"))).toEqual([404, "no_such_player"]);
  expect(code(await write(ana, "Ana"))).toEqual([409, "letter_to_oneself"]);
  expect(code(await write(ana, "Zoé", " \n "))).toEqual([400, "letter_empty"]);
  expect(code(await write(ana, "Zoé", "a".repeat(SETTINGS.letters.length + 1)))).toEqual([400, "letter_length"]);
  expect(code(await write(ana, "Zoé", "Hello", "a".repeat(SETTINGS.letters.subjectLength + 1)))).toEqual([400, "letter_length"]);
  const passer = await guest(game, "Dora");
  expect(code(await write(passer, "Zoé"))).toEqual([409, "guest_letter"]);
  // Who has no account still receives.
  expect((await write(ana, "Dora")).statusCode).toBe(204);
  expect((await box(passer)).letters).toHaveLength(1);
  expect((await box(zoe)).letters).toEqual([]);
  expect((await game.browser().send("GET", "/api/letters")).statusCode).toBe(401);
}));

test("a player sends so many a day, and a full box takes no more", () => withSchema(async (pool) => {
  const { game, ana, bob } = await ready(pool);
  const fill = (from: string, to: string, count: number) => pool.query(
    `INSERT INTO letters (sender_id, recipient_id, subject, text, created_at)
     SELECT s.account_id, r.account_id, 'S', 'T', $4 FROM players s, players r, generate_series(1, $3) WHERE s.nickname = $1 AND r.nickname = $2`, [from, to, count, game.clock.now]);
  await fill("Ana", "Zoé", SETTINGS.letters.perDay);
  expect(code(await write(ana, "Zoé"))).toEqual([409, "too_many_letters"]);
  await fill("Ana", "Zoé", SETTINGS.letters.inbox - SETTINGS.letters.perDay);
  expect(code(await write(bob, "Zoé"))).toEqual([409, "inbox_full"]);
  await deleteOldLetters(pool, new Date(game.clock.now.getTime() + (SETTINGS.letters.daysKept + 1) * 86_400_000));
  expect((await write(bob, "Zoé")).statusCode).toBe(204);
}));

test("a blocked sender no longer writes, until forgiven", () => withSchema(async (pool) => {
  const { ana, zoe } = await ready(pool);
  await write(ana, "Zoé");
  const { letters: [letter] } = await box(zoe);
  expect((await zoe.send("POST", `/api/letters/${letter!.id}/block`)).json<Letters>().blocked).toEqual(["Ana"]);
  expect(code(await write(ana, "Zoé"))).toEqual([409, "blocked"]);
  expect((await zoe.send("DELETE", "/api/blocked/Ana")).json<Letters>().blocked).toEqual([]);
  expect((await write(ana, "Zoé")).statusCode).toBe(204);
}));

test("only its reader reports a letter, which is then removed from the server", () => withSchema(async (pool) => {
  const { game, ana, zoe, bob } = await ready(pool);
  await write(ana, "Zoé", "You play like a cone");
  const report = { kind: "letter", id: (await box(zoe)).letters[0]!.id, reason: "offensive" };
  expect((await bob.send("POST", "/api/reports", report)).statusCode).toBe(404);
  expect((await ana.send("POST", "/api/reports", report)).statusCode).toBe(404);
  expect((await zoe.send("POST", "/api/reports", report)).statusCode).toBe(204);
  expect(await runCommand(pool, ["reports"], game.clock.now)).toContain("letter by \"Ana\": offensive 1. First on 2027-01-04\n     Boots: You play like a cone");
  await runCommand(pool, ["delete-message", "1"], game.clock.now);
  expect((await box(zoe)).letters).toEqual([]);
  expect(await runCommand(pool, ["reports"], game.clock.now)).toBe("No open report.");
}));
