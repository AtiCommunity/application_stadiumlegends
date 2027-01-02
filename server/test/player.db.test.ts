import { expect, test } from "vitest";
import { readSides } from "../src/matches/teams.ts";
import { member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { LOOK, player, startGame } from "./helpers/game.ts";

const count = async (pool: { query(sql: string): Promise<{ rows: { n: number }[] }> }, table: string) =>
  (await pool.query(`SELECT count(*) AS n FROM ${table}`)).rows[0]!.n;

test("a visitor has no account, and looking around creates none", () => withSchema(async (pool) => {
  const visitor = (await startGame(pool)).browser();
  const response = await visitor.send("GET", "/api/me");
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ player: null, account: "none" });
  expect(response.cookies).toEqual([]);
  expect(await count(pool, "accounts")).toBe(0);
}));

test("creating a player opens a guest account on this browser", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const guest = game.browser();
  const created = await guest.send("POST", "/api/player", player("  Zoé "));
  expect(created.statusCode).toBe(201);
  expect(created.json()).toEqual({ nickname: "Zoé", position: "forward", look: LOOK, nationality: "FR", number: expect.any(Number), passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: expect.objectContaining({ members: 1 }) });
  expect(created.cookies).toMatchObject([{ name: "__Host-stadium", httpOnly: true, secure: true, sameSite: "Lax", path: "/" }]);
  expect((await guest.send("GET", "/api/me")).json()).toEqual({ player: created.json(), account: "guest" });
  expect((await game.browser().send("GET", "/api/me")).json()).toEqual({ player: null, account: "none" });
}));

test("neither the database nor the log holds a usable session", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const guest = game.browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  const token = [...guest.jar.values()][0]!;
  const { rows } = await pool.query("SELECT encode(token_hash, 'base64') AS b, encode(token_hash, 'escape') AS e FROM sessions");
  expect(rows).toHaveLength(1);
  expect(JSON.stringify(rows)).not.toContain(token);
  expect(game.log()).not.toContain(token);
}));

test("two people picking the same nickname at once: one gets it, the other is told", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const answers = await Promise.all([
    game.browser("203.0.113.1").send("POST", "/api/player", player("Jean-Mi")),
    game.browser("203.0.113.2").send("POST", "/api/player", player("JEAN MI")),
  ]);
  expect(answers.map((answer) => answer.statusCode).toSorted()).toEqual([201, 409]);
  expect(answers.find((answer) => answer.statusCode === 409)!.json()).toEqual({ error: "nickname_taken" });
  expect(await count(pool, "accounts")).toBe(1);
  expect(await count(pool, "sessions")).toBe(1);
}));

test("one player per account, even with simultaneous requests", () => withSchema(async (pool) => {
  const guest = (await startGame(pool)).browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  const answers = await Promise.all([1, 2].map((n) => guest.send("POST", "/api/player", player(`Zoé ${n}`))));
  for (const answer of answers) {
    expect(answer.statusCode).toBe(409);
    expect(answer.json()).toEqual({ error: "player_exists" });
  }
  expect(await count(pool, "players")).toBe(1);
}));

test.each([
  ["nickname_length", { ...player("ab") }],
  ["nickname_characters", { ...player("a<b>c") }],
  ["nickname_refused", { ...player("Hitler") }],
  ["invalid_request", { ...player("Zoé"), position: "referee" }],
  ["invalid_request", { ...player("Zoé"), look: { ...LOOK, nose: 99 } }],
  ["invalid_request", { ...player("Zoé"), nationality: "ZZ" }],
  ["invalid_request", { nickname: "Zoé" }],
  ["invalid_request", { ...player("Zoé"), nickname: 13 }],
])("a wrong creation is refused: %s", (error, body) => withSchema(async (pool) => {
  const answer = await (await startGame(pool)).browser().send("POST", "/api/player", body);
  expect(answer.statusCode).toBe(400);
  expect(answer.json()).toEqual({ error });
  expect(answer.cookies).toEqual([]);
  expect(await count(pool, "accounts")).toBe(0);
}));

test("look and position can change, the nickname cannot", () => withSchema(async (pool) => {
  const guest = (await startGame(pool)).browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  const look = { ...LOOK, hair: 3 };
  expect((await guest.send("PATCH", "/api/player", { look })).json()).toEqual({ nickname: "Zoé", position: "forward", look, nationality: "FR", number: expect.any(Number), passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: expect.objectContaining({ members: 1 }) });
  expect((await guest.send("PATCH", "/api/player", { position: "goalkeeper" })).json())
    .toEqual({ nickname: "Zoé", position: "goalkeeper", look, nationality: "FR", number: expect.any(Number), passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: expect.objectContaining({ members: 1 }) });
  for (const body of [{ nickname: "Léa" }, { look: { ...LOOK, nose: -1 } }, { position: "coach" }, { nationality: "fr" }, { nationality: null }, {}]) {
    const answer = await guest.send("PATCH", "/api/player", body);
    expect([answer.statusCode, answer.json()]).toEqual([400, { error: "invalid_request" }]);
  }
  expect((await guest.send("GET", "/api/me")).json().player).toEqual({ nickname: "Zoé", position: "goalkeeper", look, nationality: "FR", number: expect.any(Number), passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: expect.objectContaining({ members: 1 }) });
}));

test("the nationality can change, and is empty for players from before it was asked", () => withSchema(async (pool) => {
  const guest = (await startGame(pool)).browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  await pool.query("UPDATE players SET nationality = NULL");
  expect((await guest.send("GET", "/api/me")).json().player.nationality).toBeNull();
  expect((await guest.send("PATCH", "/api/player", { nationality: "SN" })).json()).toMatchObject({ nationality: "SN", look: LOOK, position: "forward" });
  expect((await guest.send("GET", "/api/me")).json().player.nationality).toBe("SN");
}));

test("the way to pass and to tackle can change, and comes onto the field", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const guest = game.browser();
  await guest.send("POST", "/api/player", player("Zoé"));
  expect((await guest.send("PATCH", "/api/player", { passingStyle: "long" })).json()).toMatchObject({ passingStyle: "long", tacklingStyle: "normal" });
  expect((await guest.send("PATCH", "/api/player", { tacklingStyle: "hard" })).json()).toMatchObject({ passingStyle: "long", tacklingStyle: "hard" });
  expect((await guest.send("PATCH", "/api/player", { tacklingStyle: "flying" })).statusCode).toBe(400);
  const { rows: [{ club_id: club }] } = await pool.query("SELECT club_id FROM club_members");
  const client = await pool.connect();
  const { teams } = await readSides(client, [club], game.clock.now);
  client.release();
  const onField = teams.get(club)!.players.find((one) => one !== null && one.accountId !== null);
  expect(onField?.styles).toEqual({ passingStyle: "long", tacklingStyle: "hard" });
}));

test("changing a player needs a session", () => withSchema(async (pool) => {
  const answer = await (await startGame(pool)).browser().send("PATCH", "/api/player", { position: "defender" });
  expect([answer.statusCode, answer.json()]).toEqual([401, { error: "no_session" }]);
}));

test("a write coming from another site, or from nowhere, is refused", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const guest = game.browser();
  const foreign = await guest.send("POST", "/api/player", player("Zoé"), { origin: "https://evil.example" });
  const unknown = await game.app.inject({ method: "POST", url: "/api/player", payload: player("Zoé") });
  for (const answer of [foreign, unknown]) expect([answer.statusCode, answer.json()]).toEqual([403, { error: "bad_origin" }]);
  expect(await count(pool, "accounts")).toBe(0);
}));

test("one address creates at most 30 accounts an hour, and a taken nickname does not count", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  for (let n = 0; n < 30; n++) {
    expect((await game.browser().send("POST", "/api/player", player(`Player ${n}`))).statusCode).toBe(201);
    if (n < 5) expect((await game.browser().send("POST", "/api/player", player("Player 0"))).statusCode).toBe(409);
  }
  const refused = await game.browser().send("POST", "/api/player", player("One more"));
  expect([refused.statusCode, refused.json()]).toEqual([429, { error: "too_many_requests" }]);
  expect((await game.browser("203.0.113.2").send("POST", "/api/player", player("One more"))).statusCode).toBe(201);
}));

test("a player says something about themselves, which the others read, or nothing any more", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [ana, zoe] = [await member(game, pool, "Ana"), await member(game, pool, "Zoé")];
  const say = (words: string) => zoe.send("PATCH", "/api/player", { words });
  const read = async () => (await ana.send("GET", "/api/players/zoe")).json<{ words?: string }>().words;
  expect((await say("  Born \n to be on the bench ")).json()).toMatchObject({ words: "Born to be on the bench" });
  expect(await read()).toBe("Born to be on the bench");
  expect((await say("what a b1tch")).json()).toEqual({ error: "message_refused" });
  expect((await say("a".repeat(201))).json()).toEqual({ error: "message_length" });
  // Another change leaves it there.
  await zoe.send("PATCH", "/api/player", { position: "defender" });
  expect(await read()).toBe("Born to be on the bench");
  expect((await say(" ")).json()).not.toHaveProperty("words");
  expect(await read()).toBeUndefined();
}));
