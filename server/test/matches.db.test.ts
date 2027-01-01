import { readFileSync } from "node:fs";
import type pg from "pg";
import { expect, test } from "vitest";
import type { Match, Me, Progress } from "../src/api.ts";
import { CLUBS } from "../src/content/clubs.ts";
import { FORMATION, type Lineup, type PlayedMatch } from "../src/game/match.ts";
import { migrate } from "../src/db/migrate.ts";
import { deleteOldMatches } from "../src/matches/clean.ts";
import { withSchema } from "./helpers/db.ts";
import { LOOK, player, startGame } from "./helpers/game.ts";

type Game = Awaited<ReturnType<typeof startGame>>;
type Browser = ReturnType<Game["browser"]>;
const SECOND = 1 / 86_400;

async function hired(pool: pg.Pool) {
  const game = await startGame(pool);
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  return { game, zoe };
}

const latest = async (browser: Browser) => (await browser.send("GET", "/api/matches/latest")).json<Match>();
const progressOf = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>();
const collect = async (browser: Browser) => (await browser.send("POST", "/api/progress/collect")).json<Progress>();
const stored = async (pool: pg.Pool) =>
  (await pool.query<{ home: Lineup; result: PlayedMatch }>("SELECT home, result FROM matches ORDER BY id")).rows[0]!;
const count = async (pool: pg.Pool, table: string) => Number((await pool.query(`SELECT count(*) FROM ${table}`)).rows[0].count);

test("creating a player hires them and starts their welcome match", () => withSchema(async (pool) => {
  const { zoe } = await hired(pool);
  const { player: me } = (await zoe.send("GET", "/api/me")).json<Me>();
  expect(Object.keys(CLUBS)).toContain(me!.club);
  const match = await latest(zoe);
  expect(match).toMatchObject({
    now: "2027-01-04T12:00:00.000Z", kickOff: "2027-01-04T12:00:00.000Z", endsAt: "2027-01-04T12:01:00.000Z",
    score: [0, 0], moments: [], halfTime: null, end: null, home: { club: me!.club }, you: { side: "home" },
  });
  expect(Object.keys(CLUBS)).toContain(match.away.club);
  expect(match.away.club).not.toBe(match.home.club);
  expect((await progressOf(zoe)).match).toEqual({ id: match.id, endsAt: match.endsAt, settled: false });
}));

test("a player who cannot be created leaves no match behind", () => withSchema(async (pool) => {
  const { game } = await hired(pool);
  const results = await Promise.all(Array.from({ length: 4 }, () => game.browser().send("POST", "/api/player", player("Rival"))));
  expect(results.map(({ statusCode }) => statusCode).toSorted()).toEqual([201, 409, 409, 409]);
  expect([await count(pool, "matches"), await count(pool, "match_players")]).toEqual([2, 2]);
}));

test("the player is in the line-up, in their position, under their nickname, among 21 different names", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  for (const position of ["goalkeeper", "defender", "midfielder", "forward"]) {
    const browser = game.browser();
    await browser.send("POST", "/api/player", { ...player(`My ${position}`), position });
    const { home, away, you } = await latest(browser);
    expect(home.players[you!.place]).toEqual({ name: `My ${position}`, position });
    for (const side of [home, away]) expect(side.players.map((one) => one.position)).toEqual(FORMATION);
    expect(new Set([...home.players, ...away.players].map(({ name }) => name)).size).toBe(22);
  }
}));

test("before its time, no answer gives away a moment, the score, a grade, a reward or how much is left", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const { result } = await stored(pool);
  const early = JSON.stringify([await latest(zoe), await progressOf(zoe)]);
  expect(early).not.toMatch(/"(grades|strength|result|final|reward":\{|actor)/);
  let seen = 0;
  for (let second = 0; second < 60; second++) {
    const match = await latest(zoe);
    expect(match.end).toBeNull();
    expect(match.moments).toEqual(result.moments.slice(0, match.moments.length));
    expect(match.moments.length).toBeGreaterThanOrEqual(seen);
    expect(match.moments.length).toBeLessThanOrEqual(seen + 1);
    expect(match.halfTime).toBe(Date.parse(match.now) >= Date.parse(match.kickOff) + 45_000 ? result.halfTime : match.halfTime);
    for (const side of [0, 1] as const) {
      expect(match.score[side]).toBe(match.moments.filter((one) => one.action === "goal" && one.side === (side === 0 ? "home" : "away")).length);
    }
    seen = match.moments.length;
    game.wait(SECOND);
  }
  expect((await latest(zoe)).moments).toEqual(result.moments);
}));

test("nextAt says when something new can be seen, until the final whistle", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const { result } = await stored(pool);
  let match = await latest(zoe);
  let steps = 0;
  while (match.nextAt) {
    game.clock.now = new Date(Date.parse(match.nextAt) - 1);
    const before = await latest(zoe);
    expect({ ...before, now: "" }).toEqual({ ...match, now: "" });
    game.clock.now = new Date(match.nextAt);
    match = await latest(zoe);
    steps++;
  }
  // Every moment, half-time and the final whistle.
  expect(steps).toBe(result.moments.length + 2);
  expect(match).toMatchObject({ score: result.score, moments: result.moments, halfTime: result.halfTime });
  expect(match.end).toMatchObject({ line: result.final, grades: result.grades });
}));

test("coins and popularity are credited once after the final whistle, whatever the number of tabs", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(59 * SECOND);
  expect(await collect(zoe)).toMatchObject({ coins: 100, popularity: { points: 0 }, match: { settled: false } });
  game.wait(SECOND);
  const { end } = await latest(zoe);
  const answers = await Promise.all(Array.from({ length: 5 }, () => collect(zoe)));
  for (const answer of answers) {
    expect(answer).toMatchObject({ coins: 100 + end!.reward!.coins, popularity: { points: end!.reward!.popularity }, match: { settled: true } });
  }
  expect((await pool.query("SELECT amount FROM ledger WHERE reason = 'match'")).rows).toEqual([{ amount: end!.reward!.coins }]);
}));

test("whoever leaves before the end is paid on their next visit", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(3);
  expect((await progressOf(zoe)).match).toMatchObject({ settled: false });
  expect((await collect(zoe)).coins).toBeGreaterThanOrEqual(120);
}));

test("a match stays as it was played when its player changes look or position", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(60 * SECOND);
  const before = await latest(zoe);
  await zoe.send("PATCH", "/api/player", { position: "goalkeeper", look: { ...LOOK, nose: 2 } });
  expect(await latest(zoe)).toEqual(before);
}));

test("a deleted player leaves the match, under another name", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(1);
  const before = await latest(zoe);
  const lou = game.browser();
  await lou.send("POST", "/api/player", player("Lou"));
  await pool.query("DELETE FROM accounts WHERE id = (SELECT account_id FROM players WHERE nickname = 'Zoé')");
  const after = (await lou.send("GET", `/api/matches/${before.id}`)).json<Match>();
  expect(JSON.stringify((await pool.query("SELECT * FROM matches")).rows)).not.toContain("Zoé");
  expect(after.home.players[before.you!.place]!.name.length).toBeGreaterThan(3);
  expect(after).toMatchObject({ moments: before.moments, score: before.score });
}));

test("someone else's match can be read, without their reward", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(1);
  const own = await latest(zoe);
  const lou = game.browser();
  await lou.send("POST", "/api/player", player("Lou"));
  const seen = (await lou.send("GET", `/api/matches/${own.id}`)).json<Match>();
  expect(seen).toEqual({ ...own, you: null, end: { ...own.end, reward: null } });
  expect((await game.browser().send("GET", `/api/matches/${own.id}`)).statusCode).toBe(401);
}));

test("an unknown match, or a match older than 14 days, is not found", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const { id } = await latest(zoe);
  for (const unknown of ["999", "0", "zoe", "1e3", "99999999999999999999"]) {
    expect((await zoe.send("GET", `/api/matches/${unknown}`)).statusCode, unknown).toBe(404);
  }
  game.wait(14.1);
  expect((await zoe.send("GET", `/api/matches/${id}`)).statusCode).toBe(404);
  expect((await zoe.send("GET", "/api/matches/latest")).json()).toBeNull();
  expect((await progressOf(zoe)).match).toBeNull();
}));

test("matches are removed after 14 days, once everyone is paid", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(13);
  await deleteOldMatches(pool, game.clock.now);
  game.wait(2);
  await deleteOldMatches(pool, game.clock.now);
  expect(await count(pool, "matches")).toBe(1);
  expect((await collect(zoe)).coins).toBeGreaterThan(100);
  await deleteOldMatches(pool, game.clock.now);
  expect([await count(pool, "matches"), await count(pool, "match_players")]).toEqual([0, 0]);
}));

test("players who existed before this version are shared out between the clubs, without a match", () => withSchema(async (pool) => {
  const { zoe } = await hired(pool);
  await pool.query("DROP TABLE match_players, matches; DROP FUNCTION forget_player; ALTER TABLE players DROP COLUMN club");
  await pool.query("DELETE FROM schema_migrations WHERE name = '006_matches.sql'");
  await migrate(pool);
  const { player: me } = (await zoe.send("GET", "/api/me")).json<Me>();
  expect(Object.keys(CLUBS)).toContain(me!.club);
  expect((await zoe.send("GET", "/api/matches/latest")).json()).toBeNull();
  expect((await progressOf(zoe)).match).toBeNull();
  const migration = readFileSync(new URL("../src/db/migrations/006_matches.sql", import.meta.url), "utf8");
  for (const club of Object.keys(CLUBS).slice(0, 16)) expect(migration).toContain(`'${club}'`);
}));
