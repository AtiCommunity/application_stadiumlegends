import type pg from "pg";
import { expect, test } from "vitest";
import type { Club, ClubList, Progress } from "../src/api.ts";
import { deleteStaleGuests } from "../src/accounts/accounts.ts";
import { deleteAccount } from "../src/accounts/permanent.ts";
import { CLUBS } from "../src/content/clubs.ts";
import { type Browser, clubOf, code, CREST, found, guest, join, leave, me, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame } from "./helpers/game.ts";

const count = async (pool: pg.Pool, sql: string) => Number((await pool.query(`SELECT count(*) FROM ${sql}`)).rows[0].count);
const coinsOf = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>().coins;
/** Players added straight into the database, as members of a club. */
async function crowd(pool: pg.Pool, clubId: number, size: number) {
  for (let index = 0; index < size; index++) {
    await pool.query(
      `WITH account AS (INSERT INTO accounts (created_at, last_seen_at) VALUES ('2027-01-04', '2027-01-04') RETURNING id),
         player AS (INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
           SELECT id, 'Fan ' || id, 'fan' || id, 'defender', '{}', '2027-01-04', 1000, 0, 100, '2027-01-04', 10, 10, 10, 10, 10 FROM account RETURNING account_id)
       INSERT INTO club_members (account_id, club_id, role, hired, joined_at) SELECT account_id, $1, 'member', false, '2027-01-04' FROM player`, [clubId]);
  }
}

test("new players share out between the game-run clubs, and reserve sides open once all are full", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  expect(await count(pool, "clubs")).toBe(48);
  const clubs = new Set<number>();
  for (const name of ["Ada", "Bob", "Cléo", "Dan"]) {
    const { club } = await me(await guest(game, name));
    expect(club).toMatchObject({ side: 1, name: null, members: 1, open: true, crest: CLUBS[club.game!] });
    clubs.add(club.id);
  }
  expect(clubs.size).toBe(4);
  for (const { id } of (await pool.query<{ id: number }>("SELECT id FROM clubs")).rows) await crowd(pool, id, clubs.has(id) ? 10 : 11);
  const { club } = await me(await guest(game, "Eve"));
  expect(club).toMatchObject({ side: 2, members: 1 });
  expect(Object.keys(CLUBS)).toContain(club.game);
  expect((await me(await guest(game, "Fay"))).club.id).toBe(club.id);
}));

test("twelve players who arrive together never overfill a club", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  await pool.query("DELETE FROM clubs WHERE game <> 'goat'");
  await Promise.all(Array.from({ length: 12 }, (_, index) => guest(game, `Player ${index}`)));
  const { rows } = await pool.query("SELECT c.side, count(*)::int AS members FROM clubs c JOIN club_members m ON m.club_id = c.id GROUP BY c.side ORDER BY 1");
  expect(rows).toEqual([{ side: 1, members: 11 }, { side: 2, members: 1 }]);
}));

test("founding a club makes its president, and only the first one is free", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const response = await found(zoe, "  Les   Bidons ", false);
  expect(response.statusCode).toBe(201);
  expect(response.json<Club>()).toMatchObject({
    game: null, side: 1, name: "Les Bidons", crest: CREST, members: 1, open: false, you: { role: "president", hired: false }, asked: false, waitUntil: null,
    people: [{ nickname: "Zoé", position: "forward", talent: 50, role: "president", active: true }],
  });
  expect((await me(zoe)).club.name).toBe("Les Bidons");
  expect(await coinsOf(zoe)).toBe(100);

  expect((await leave(zoe)).json<Club>()).toMatchObject({ name: null, members: 1, you: { role: "member", hired: true } });
  expect(await count(pool, "clubs WHERE game IS NULL")).toBe(0);
  game.wait(1);
  expect(code(await found(zoe, "Les Bidons"))).toEqual([409, "no_coins"]);
  await pool.query("UPDATE players SET coins = 1005");
  await pool.query("INSERT INTO ledger (account_id, currency, amount, reason, created_at) SELECT account_id, 'coins', 905, 'test', now() FROM players");
  expect((await found(zoe, "Les Bidons")).statusCode).toBe(201);
  expect(await coinsOf(zoe)).toBe(5);
  expect((await pool.query("SELECT sum(amount)::int AS sum FROM ledger")).rows[0].sum).toBe(5);
}));

test("club names follow the rules of nicknames, and two cannot look the same", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [one, two] = [await member(game, pool, "One"), await member(game, pool, "Two")];
  expect(code(await found(one, "AB"))).toEqual([400, "club_name_length"]);
  expect(code(await found(one, "A".repeat(25)))).toEqual([400, "club_name_length"]);
  expect(code(await found(one, "Goal <b>"))).toEqual([400, "club_name_characters"]);
  expect(code(await one.send("POST", "/api/clubs", { name: "Fine", crest: { ...CREST, symbol: "gone" }, open: true }))).toEqual([400, "invalid_request"]);
  expect((await found(one, "É".repeat(24))).statusCode).toBe(201);
  await found(two, "Étoile-du-Sud");
  const three = await member(game, pool, "Three");
  expect(code(await found(three, "etoile du sud"))).toEqual([409, "club_name_taken"]);
  expect((await found(three, "Étoile du Nord")).statusCode).toBe(201);
}));

test("guests stay in the clubs run by the game", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, bob] = [await member(game, pool, "Zoé"), await guest(game, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  expect(code(await found(bob, "Mes Bidons"))).toEqual([409, "guest"]);
  expect(code(await join(bob, id))).toEqual([409, "guest"]);
  const other = (await pool.query<{ id: number }>("SELECT id FROM clubs WHERE game IS NOT NULL AND id <> $1 LIMIT 1", [(await me(bob)).club.id])).rows[0]!;
  expect((await join(bob, other.id)).json<Club>()).toMatchObject({ id: other.id, you: { role: "member", hired: false } });
}));

test("an open club is joined at once, a closed one on request, which can be taken back", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, max, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Max"), await member(game, pool, "Bob")];
  const open = (await found(zoe, "Portes Ouvertes")).json<Club>();
  const closed = (await found(max, "Portes Closes", false)).json<Club>();
  expect((await join(bob, closed.id)).json<Club>()).toMatchObject({ id: closed.id, you: null, asked: true, members: 1 });
  expect((await join(bob, closed.id)).json<Club>().asked).toBe(true);
  expect(await count(pool, "club_requests")).toBe(1);
  expect((await bob.send("DELETE", `/api/clubs/${closed.id}/request`)).json<Club>().asked).toBe(false);
  await join(bob, closed.id);
  expect((await join(bob, open.id)).json<Club>()).toMatchObject({ members: 2, you: { role: "member", hired: false } });
  // Joining a club withdraws the other requests.
  expect(await count(pool, "club_requests")).toBe(0);
  expect((await clubOf(zoe)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Zoé", "president"], ["Bob", "member"]]);
  expect(code(await join(bob, closed.id))).toEqual([409, "in_club"]);
  expect(code(await found(bob, "Encore Un"))).toEqual([409, "in_club"]);
}));

test("the last place goes to one of those who press together", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  await crowd(pool, id, 16);
  const rivals = await Promise.all(["Ada", "Bob", "Dan"].map((name) => member(game, pool, name)));
  const answers = await Promise.all(rivals.map((browser) => join(browser, id)));
  expect(answers.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 409, 409]);
  for (const answer of answers) if (answer.statusCode === 409) expect(answer.json()).toEqual({ error: "club_full" });
  expect((await clubOf(zoe)).members).toBe(18);
}));

test("no wait to leave the club that hired you, 24 hours after any other", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, max, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Max"), await member(game, pool, "Bob")];
  const first = (await found(zoe, "Premier")).json<Club>();
  const second = (await found(max, "Second")).json<Club>();
  expect(code(await leave(bob))).toEqual([409, "hired"]);
  expect((await join(bob, first.id)).statusCode).toBe(200);
  const hired = (await leave(bob)).json<Club>();
  expect(hired).toMatchObject({ game: expect.any(String), you: { role: "member", hired: true }, waitUntil: "2027-01-05T12:00:00.000Z" });
  expect(code(await join(bob, second.id))).toEqual([409, "too_soon"]);
  expect(code(await found(bob, "Troisième"))).toEqual([409, "too_soon"]);
  game.wait(1 - 1 / 86_400);
  expect(code(await join(bob, second.id))).toEqual([409, "too_soon"]);
  game.wait(1 / 86_400);
  expect((await clubOf(bob)).waitUntil).toBeNull();
  expect((await join(bob, second.id)).statusCode).toBe(200);
}));

test("a club never stays without a president: when they leave or delete their account, the longest-standing member takes over", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, ada, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Ada"), await member(game, pool, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  for (const browser of [ada, bob]) {
    game.wait(0.1);
    await join(browser, id);
  }
  await leave(zoe);
  expect((await clubOf(bob)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Ada", "president"], ["Bob", "member"]]);
  await deleteAccount(pool, (await clubOf(bob)).people[0]!.id);
  expect((await clubOf(bob)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Bob", "president"]]);
  await deleteAccount(pool, (await clubOf(bob)).people[0]!.id);
  expect(await count(pool, "clubs WHERE game IS NULL")).toBe(0);
}));

test("everyone leaving at the same time breaks nothing", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const all = await Promise.all(["Zoé", "Ada", "Bob", "Dan"].map((name) => member(game, pool, name)));
  const { id } = (await found(all[0]!, "Les Bidons")).json<Club>();
  for (const browser of all.slice(1)) await join(browser, id);
  const answers = await Promise.all([...all.slice(0, 3).map(leave), deleteAccount(pool, (await clubOf(all[3]!)).people.find(({ nickname }) => nickname === "Dan")!.id)]);
  expect(answers.slice(0, 3).map((answer) => answer!.statusCode)).toEqual([200, 200, 200]);
  expect(await count(pool, "clubs WHERE game IS NULL")).toBe(0);
  expect(await count(pool, "club_members")).toBe(3);
}));

test("the search finds player-run clubs by any part of their name, and the list suggests open ones with room", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const names = ["Étoile du Sud", "Sud Fromage", "Nord Club"];
  const presidents: Browser[] = [];
  for (const [index, name] of names.entries()) {
    const browser = await member(game, pool, `Player ${index}`);
    presidents.push(browser);
    await found(browser, name, name !== "Sud Fromage");
  }
  const list = async (search?: string) => (await presidents[0]!.send("GET", `/api/clubs${search === undefined ? "" : `?search=${encodeURIComponent(search)}`}`)).json<ClubList>();
  expect((await list("sud")).clubs.map(({ name }) => name).toSorted()).toEqual(["Sud Fromage", "Étoile du Sud"]);
  expect((await list("ETOILE DU")).clubs.map(({ name }) => name)).toEqual(["Étoile du Sud"]);
  for (const nothing of ["%", "_", "'; DROP"]) expect((await list(nothing)).clubs, nothing).toEqual([]);
  const suggested = await list();
  expect(suggested.clubs.map(({ name }) => name).toSorted()).toEqual(["Nord Club", "Étoile du Sud"]);
  expect(suggested.gameRun).toHaveLength(48);
}));

test("no answer about a club gives away an address or somebody's coins", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  await join(bob, id);
  const seen = JSON.stringify([await clubOf(bob), (await bob.send("GET", "/api/clubs")).json()]);
  expect(seen).not.toMatch(/@|mail|coins|account|seen/i);
}));

test("unknown clubs, and requests without a session or with more than expected, are refused", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  for (const id of ["0", "-1", "999999", "abc", "9".repeat(30)]) {
    expect(code(await zoe.send("GET", `/api/clubs/${id}`)), id).toEqual([404, "not_found"]);
    expect(code(await zoe.send("POST", `/api/clubs/${id}/join`)), id).toEqual([404, "not_found"]);
  }
  expect(code(await zoe.send("POST", "/api/clubs", { name: "Fine", crest: CREST, open: true, coins: 5 }))).toEqual([400, "invalid_request"]);
  for (const [method, url] of [["GET", "/api/clubs"], ["GET", "/api/clubs/1"], ["POST", "/api/clubs/1/join"], ["POST", "/api/club/leave"]] as const) {
    expect(code(await game.browser().send(method, url))).toEqual([401, "no_session"]);
  }
}));

test("guests who never come back leave room, and a player who changes look keeps their club", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await guest(game, "Zoé");
  const { club } = await me(zoe);
  expect((await zoe.send("PATCH", "/api/player", { position: "defender" })).json()).toMatchObject({ position: "defender", club });
  expect((await game.browser().send("POST", "/api/player", player("Zoé"))).json()).toEqual({ error: "nickname_taken" });
  expect(await count(pool, "club_members")).toBe(1);
  game.wait(31);
  await deleteStaleGuests(pool, game.clock.now);
  expect([await count(pool, "club_members"), await count(pool, "clubs")]).toEqual([0, 48]);
}));
