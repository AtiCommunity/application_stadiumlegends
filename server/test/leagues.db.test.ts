import type pg from "pg";
import { expect, test } from "vitest";
import { arrangePlaces } from "../src/leagues/places.ts";
import { transaction } from "../src/db/pool.ts";
import { clubOf, code, crowd, found, guest, join, leave, me, member } from "./helpers/clubs.ts";
import { startGame } from "./helpers/game.ts";
import { withSchema } from "./helpers/db.ts";

const arrange = (pool: pg.Pool) => transaction(pool, arrangePlaces);
const leagues = async (pool: pg.Pool) =>
  (await pool.query("SELECT level, division, count(club_id)::int AS clubs FROM league_places GROUP BY level, division ORDER BY level, division")).rows
    .map(({ level, division, clubs }) => [level, division, clubs]);
const THREE = [[1, 1, 16], [2, 1, 16], [2, 2, 16]];
const SEVEN = [...THREE, [3, 1, 16], [3, 2, 16], [3, 3, 16], [3, 4, 16]];
/** Gives one more real member to every club run by the game of the lowest level, except so many that have none. */
async function settle(pool: pg.Pool, except: number): Promise<void> {
  const { rows } = await pool.query<{ club_id: number }>(
    `SELECT club_id FROM league_places p JOIN clubs c ON c.id = club_id WHERE game IS NOT NULL AND level = (SELECT max(level) FROM league_places)
     ORDER BY EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id), club_id`);
  for (const { club_id: id } of rows.slice(except)) await crowd(pool, id, 1);
}

test("the 48 clubs of the game fill three leagues on two levels, each with eleven names for good", () => withSchema(async (pool) => {
  await startGame(pool);
  await arrange(pool);
  expect(await leagues(pool)).toEqual(THREE);
  const names = async () => (await pool.query("SELECT club_id, place, name, form FROM fictional_players ORDER BY club_id, place")).rows;
  const before = await names();
  expect(before).toHaveLength(48 * 11);
  for (let club = 0; club < 48; club++) expect(new Set(before.slice(club * 11, club * 11 + 11).map(({ name }) => name)).size).toBe(11);
  await arrange(pool);
  expect(await names()).toEqual(before);
}));

test("a new club takes over the place of a game-run club without real members, with its points", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  await settle(pool, 1);
  const { rows: [free] } = await pool.query(
    `UPDATE league_places p SET played = 9, won = 5, lost = 4, scored = 12, conceded = 8 FROM clubs c WHERE c.id = club_id AND level = 2
       AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id) RETURNING division, slot, club_id`);
  await found(zoe, "Gang des Lacets");
  const { rows: [place] } = await pool.query("SELECT division, slot, points, club_id FROM league_places WHERE played = 9");
  expect(place).toMatchObject({ division: free.division, slot: free.slot, points: 15 });
  const { club } = await me(zoe);
  expect(club).toMatchObject({ id: place.club_id, league: { level: 2, division: free.division, rank: 1 } });
  expect(await leagues(pool)).toEqual(THREE);
  // The former one is not in the game any more: nobody finds it or joins it.
  const bob = await member(game, pool, "Bob");
  expect((await bob.send("GET", "/api/clubs")).json().gameRun.map(({ id }: { id: number }) => id)).not.toContain(free.club_id);
  expect(code(await join(bob, free.club_id))).toEqual([404, "not_found"]);
}));

test("when every game-run club of the lowest level has real members, a new level opens, full", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  await settle(pool, 0);
  await found(zoe, "Gang des Lacets");
  expect(await leagues(pool)).toEqual(SEVEN);
  expect((await me(zoe)).club.league).toMatchObject({ level: 3 });
  // Reserve sides of the same clubs, one of each before a third.
  const { rows } = await pool.query("SELECT side, count(*)::int AS clubs FROM clubs WHERE game IS NOT NULL GROUP BY side ORDER BY side");
  expect(rows).toEqual([{ side: 1, clubs: 48 }, { side: 2, clubs: 48 }, { side: 3, clubs: 16 }]);
}));

test("eight clubs founded at the same moment get eight places", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const players = await Promise.all(Array.from({ length: 8 }, (_, n) => member(game, pool, `Player ${n}`)));
  await settle(pool, 3);
  const answers = await Promise.all(players.map((player, n) => found(player, `Club ${n}`)));
  expect(answers.map(({ statusCode }) => statusCode)).toEqual(Array(8).fill(201));
  expect(await leagues(pool)).toEqual(SEVEN);
  expect((await pool.query("SELECT 1 FROM league_places p JOIN clubs c ON c.id = club_id WHERE game IS NULL")).rowCount).toBe(8);
}));

test("a club that closes leaves its place and its points to a game-run club", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  await found(zoe, "Gang des Lacets");
  await pool.query("UPDATE league_places SET played = 1, won = 1 WHERE club_id = $1", [(await me(zoe)).club.id]);
  await leave(zoe);
  await arrange(pool);
  expect(await leagues(pool)).toEqual(THREE);
  expect((await pool.query("SELECT points, game IS NOT NULL AS game_run FROM league_places JOIN clubs c ON c.id = club_id WHERE played = 1")).rows)
    .toEqual([{ points: 3, game_run: true }]);
}));

test("clubs founded before the leagues get a place too", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const { id } = (await found(zoe, "Gang des Lacets")).json();
  await pool.query("UPDATE league_places SET club_id = NULL WHERE club_id = $1", [id]);
  expect((await clubOf(zoe)).league).toBeNull();
  await arrange(pool);
  expect((await clubOf(zoe)).league).toMatchObject({ level: 2 });
  expect(await leagues(pool)).toEqual(THREE);
}));

test("newcomers join clubs of the lowest level by four, before the next club opens its door", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const clubs: number[] = [];
  for (let n = 0; n < 9; n++) {
    const { club } = await me(await guest(game, `Player ${n}`));
    expect(club.league!.level).toBe(2);
    clubs.push(club.id);
  }
  expect([new Set(clubs.slice(0, 4)).size, new Set(clubs.slice(4, 8)).size, new Set(clubs).size]).toEqual([1, 1, 3]);
}));

test("once every club has four newcomers, the emptiest takes the next one, up to eleven", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const { rows } = await pool.query<{ club_id: number }>("SELECT club_id FROM league_places WHERE level = 2 ORDER BY club_id");
  for (const [index, { club_id: id }] of rows.entries()) await crowd(pool, id, index === 5 ? 4 : 11);
  expect((await me(await guest(game, "Zoé"))).club.id).toBe(rows[5]!.club_id);
  await crowd(pool, rows[5]!.club_id, 6);
  expect((await me(await guest(game, "Ada"))).club.league).toMatchObject({ level: 3 });
}));

test("the rank follows points, goal difference, goals scored, then the oldest place", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  await pool.query(`UPDATE league_places SET played = 2, won = CASE slot WHEN 7 THEN 1 WHEN 9 THEN 1 WHEN 3 THEN 1 ELSE 0 END,
    scored = CASE slot WHEN 7 THEN 3 WHEN 9 THEN 4 ELSE 1 END, conceded = CASE slot WHEN 7 THEN 1 WHEN 9 THEN 2 ELSE 1 END WHERE level = 1`);
  const zoe = await guest(game, "Zoé");
  const { gameRun } = (await zoe.send("GET", "/api/clubs")).json();
  const { rows } = await pool.query<{ slot: number; club_id: number }>("SELECT slot, club_id FROM league_places WHERE level = 1");
  const rank = (slot: number) => gameRun.find(({ id }: { id: number }) => id === rows.find((row) => row.slot === slot)!.club_id).league.rank;
  expect([9, 7, 3, 0, 1, 15].map(rank)).toEqual([1, 2, 3, 4, 5, 16]);
}));
