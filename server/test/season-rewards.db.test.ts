import type pg from "pg";
import { expect, test } from "vitest";
import type { Club, Progress } from "../src/api.ts";
import { turnSeason } from "../src/leagues/seasons.ts";
import { type Browser, found, guest, me, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

const MONDAY = new Date("2027-01-04T12:00:00Z");
const END = new Date("2027-02-01T03:00:00Z");

/** The first season has started. */
async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  await turnSeason(pool, MONDAY);
  return game;
}
/** Everybody was there on the last evening. */
const seen = (pool: pg.Pool, at = "2027-01-31T20:00:00Z") => pool.query("UPDATE accounts SET last_seen_at = $1", [at]);
/** What they won by themselves: the clubs that hired them may go up too. */
const won = async (pool: pg.Pool) => (await pool.query<{ who: string }>(
  `SELECT concat_ws(' ', nickname, kind, rank, trophies.stars) AS who FROM trophies JOIN players USING (account_id) WHERE rank IS NOT NULL ORDER BY kind, rank, nickname`)).rows.map(({ who }) => who);

/** Permanent players from the most talented to the least, arrived on that day. */
async function ranked(pool: pg.Pool, size: number, arrived = "2027-01-10T12:00:00Z") {
  await pool.query(
    `WITH account AS (INSERT INTO accounts (email, password_hash, created_at, last_seen_at)
         SELECT 'r' || n || '@mail.example', 'none', $2, $2 FROM generate_series(1, $1) n RETURNING id, email),
       player AS (INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
         SELECT id, 'R' || substring(email from '\\d+'), 'r' || substring(email from '\\d+'), 'defender', '{}', $2, 90000 - 100 * substring(email from '\\d+')::int, 0, 100, '2027-01-10', 10, 10, 10, 10, 10 FROM account RETURNING account_id)
     INSERT INTO club_members (account_id, club_id, role, hired, joined_at)
       SELECT account_id, (SELECT club_id FROM league_places WHERE level = 2 AND division = 1 AND slot = 9), 'member', true, $2::timestamptz FROM player`, [size, arrived]);
}

test("the best tenth of the arrivals and the first three win stars, without guests nor fictional players", () => withSchema(async (pool) => {
  const game = await ready(pool);
  await ranked(pool, 11);
  await guest(game, "Invité");
  await pool.query("UPDATE players SET talent_points = 100000 WHERE nickname = 'Invité'");
  await pool.query("UPDATE fictional_players SET talent_points = 200000");
  await seen(pool);
  await turnSeason(pool, END);
  expect(await won(pool)).toEqual(["R1 arrivals 1 3", "R2 arrivals 2 3", "R1 podium 1 5", "R2 podium 2 5", "R3 podium 3 5"]);
}));

test("the first of a small group of arrivals wins, and older players are not among them", () => withSchema(async (pool) => {
  const game = await ready(pool);
  await ranked(pool, 4, "2026-12-20T12:00:00Z");
  await member(game, pool, "Zoé");
  await seen(pool);
  await pool.query("UPDATE accounts SET last_seen_at = '2027-01-24T02:00:00Z' WHERE id = (SELECT account_id FROM players WHERE nickname = 'R1')");
  // Three days late: being there is still judged at the end of the season.
  await turnSeason(pool, new Date("2027-02-04T03:00:00Z"));
  expect(await won(pool)).toEqual(["Zoé arrivals 1 3", "R2 podium 1 5", "R3 podium 2 5", "R4 podium 3 5"]);
}));

test("the active members of the clubs that go up and of the champion win stars", () => withSchema(async (pool) => {
  const game = await ready(pool);
  // Zoé's club is among the first two, Ana's is not, and Max is hired by the champion.
  const [zoe, ana, max] = [await member(game, pool, "Zoé"), await member(game, pool, "Ana"), await member(game, pool, "Max")];
  const second = (await found(zoe, "Les Bidons")).json<Club>().id;
  const third = (await found(ana, "Les Brouettes")).json<Club>().id;
  for (const late of ["Absent", "Nouveau", "Parti"]) await member(game, pool, late);
  await pool.query("UPDATE club_members SET club_id = $1, joined_at = '2027-01-04' WHERE account_id IN (SELECT account_id FROM players WHERE nickname IN ('Absent', 'Nouveau', 'Parti'))", [second]);
  await pool.query("UPDATE club_members SET club_id = (SELECT club_id FROM league_places WHERE level = 1 AND slot = 5) WHERE account_id = (SELECT account_id FROM players WHERE nickname = 'Max')");
  await pool.query("UPDATE league_places SET played = 20, won = CASE WHEN slot = 5 AND level = 1 THEN 20 WHEN slot < 3 THEN 19 - slot * 2 ELSE 1 END");
  await pool.query("UPDATE league_places SET won = CASE club_id WHEN $1 THEN 18 ELSE 0 END WHERE club_id IN ($1, $2)", [second, third]);
  await seen(pool);
  await pool.query("UPDATE accounts SET last_seen_at = '2027-01-24T02:00:00Z' WHERE id = (SELECT account_id FROM players WHERE nickname = 'Absent')");
  await pool.query("UPDATE club_members SET joined_at = '2027-01-26' WHERE account_id = (SELECT account_id FROM players WHERE nickname = 'Nouveau')");
  await pool.query("UPDATE club_members SET club_id = $1 WHERE account_id = (SELECT account_id FROM players WHERE nickname = 'Parti')", [third]);
  await turnSeason(pool, END);
  const { rows } = await pool.query("SELECT nickname, kind, trophies.stars, club FROM trophies JOIN players USING (account_id) WHERE kind IN ('promoted', 'champion') ORDER BY kind");
  expect(rows).toMatchObject([{ nickname: "Max", kind: "champion", stars: 5, club: { side: 1 } }, { nickname: "Zoé", kind: "promoted", stars: 3, club: { game: null, name: "Les Bidons" } }]);
  expect((await me(zoe)).club.league).toMatchObject({ level: 1 });
  expect((await me(max)).nickname).toBe("Max");
}));

test("someone who acts or leaves the game never blocks the end of the season", () => withSchema(async (pool) => {
  await ready(pool);
  await ranked(pool, 3);
  await seen(pool);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT 1 FROM players FOR UPDATE");
    await client.query("DELETE FROM accounts WHERE id = (SELECT account_id FROM players WHERE nickname = 'R1')");
    // It does not wait for them.
    expect(await turnSeason(pool, END)).toBe(true);
    await client.query("COMMIT");
  } finally {
    client.release();
  }
  expect(await won(pool)).toEqual(["R2 podium 2 5", "R3 podium 3 5"]);
  await pool.query("DELETE FROM accounts WHERE id = (SELECT account_id FROM players WHERE nickname = 'R2')");
  expect((await pool.query("SELECT DISTINCT nickname FROM trophies LEFT JOIN players USING (account_id) ORDER BY 1")).rows).toEqual([{ nickname: "R3" }, { nickname: null }]);
  // What was left of the first one goes with the next season.
  await turnSeason(pool, new Date("2027-03-01T03:00:00Z"));
  expect((await pool.query("SELECT DISTINCT nickname FROM trophies LEFT JOIN players USING (account_id)")).rows).toEqual([{ nickname: "R3" }]);
}));

const visit = async (browser: Browser) => (await browser.send("POST", "/api/progress/visit")).json<Progress>();

test("what two seasons brought is paid at the next visit, once, even with two tabs", () => withSchema(async (pool) => {
  const game = await ready(pool);
  const zoe = await member(game, pool, "Zoé");
  await visit(zoe);
  expect((await zoe.send("GET", "/api/progress")).json<Progress>()).toMatchObject({ waiting: false, trophies: [] });
  // Hired by the champion of the first season.
  await pool.query("UPDATE club_members SET club_id = (SELECT club_id FROM league_places WHERE level = 1 AND slot = 5)");
  await pool.query("UPDATE league_places SET won = CASE slot WHEN 5 THEN 20 ELSE 0 END");
  await seen(pool);
  await turnSeason(pool, END);
  await seen(pool, "2027-02-27T12:00:00Z");
  await pool.query("UPDATE league_places SET won = CASE slot WHEN (SELECT slot FROM league_places WHERE club_id = (SELECT club_id FROM club_members)) THEN 0 ELSE 20 END");
  await turnSeason(pool, new Date("2027-03-01T03:00:00Z"));
  game.clock.now = new Date("2027-03-01T12:00:00Z");

  const before = (await zoe.send("GET", "/api/progress")).json<Progress>();
  expect(before).toMatchObject({ waiting: true, stars: 0, trophies: [] });
  const answers = await Promise.all([visit(zoe), visit(zoe)]);
  const paid = answers.find(({ trophies }) => trophies.length > 0)!;
  expect(answers.filter(({ trophies }) => trophies.length > 0)).toHaveLength(1);
  expect(paid.trophies.map(({ kind, rank, stars }) => [kind, rank, stars])).toEqual([["podium", 1, 5], ["podium", 1, 5], ["champion", null, 5], ["arrivals", 1, 3]]);
  const { club } = paid.trophies[2]!;
  expect(club).toMatchObject({ game: expect.any(String), name: null, crest: { symbol: expect.any(String) } });
  expect((await zoe.send("GET", "/api/progress")).json<Progress>()).toMatchObject({ waiting: false, stars: 18, trophies: [] });
  const { rows } = await pool.query("SELECT sum(amount)::int AS stars FROM ledger WHERE currency = 'stars' AND reason = 'season'");
  expect(rows).toEqual([{ stars: 18 }]);
}));
