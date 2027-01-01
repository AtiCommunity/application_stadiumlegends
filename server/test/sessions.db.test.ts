import { expect, test } from "vitest";
import { deleteStaleGuests } from "../src/accounts/accounts.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame } from "./helpers/game.ts";

test("a session lasts 90 days after the last visit", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const guest = game.browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  game.wait(89);
  const visit = await guest.send("GET", "/api/me");
  expect(visit.json().account).toBe("guest");
  expect(visit.cookies).toMatchObject([{ maxAge: 90 * 86_400 }]);
  game.wait(89);
  expect((await guest.send("GET", "/api/me")).json().account).toBe("guest");
  game.wait(91);
  const late = await guest.send("GET", "/api/me");
  expect(late.json()).toEqual({ player: null, account: "none" });
  expect(guest.jar.size).toBe(0);
}));

test("a visit is written at most once an hour", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const guest = game.browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  const seen = async () => (await pool.query("SELECT last_seen_at FROM accounts")).rows[0].last_seen_at as Date;
  const first = await seen();
  game.wait(0.5 / 24);
  await guest.send("GET", "/api/me");
  expect(await seen()).toEqual(first);
  game.wait(1 / 24);
  await guest.send("GET", "/api/me");
  expect(await seen()).toEqual(game.clock.now);
}));

test("a guest disappears after 30 days without a visit, and the nickname is free again", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [gone, faithful] = [game.browser(), game.browser()];
  await gone.send("POST", "/api/player", player("Zoé"));
  await faithful.send("POST", "/api/player", player("Léa"));
  game.wait(29);
  await faithful.send("GET", "/api/me");
  expect(await deleteStaleGuests(pool, game.clock.now)).toBe(0);
  game.wait(2);
  expect(await deleteStaleGuests(pool, game.clock.now)).toBe(1);
  expect((await pool.query("SELECT nickname FROM players")).rows).toEqual([{ nickname: "Léa" }]);
  expect((await pool.query("SELECT 1 FROM sessions")).rowCount).toBe(1);
  expect((await gone.send("GET", "/api/me")).json().account).toBe("none");
  expect((await game.browser().send("POST", "/api/player", player("Zoé"))).statusCode).toBe(201);
}));
