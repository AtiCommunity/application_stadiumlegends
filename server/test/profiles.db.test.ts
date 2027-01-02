import type pg from "pg";
import { expect, test } from "vitest";
import type { Character, Club, PlayerRanking, Profile } from "../src/api.ts";
import { arrangePlaces } from "../src/leagues/places.ts";
import { transaction } from "../src/db/pool.ts";
import { startDay } from "../src/rankings/daily.ts";
import { type Browser, guest, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { LOOK, startGame } from "./helpers/game.ts";

const open = (browser: Browser, nickname: string) => browser.send("GET", `/api/players/${encodeURIComponent(nickname)}`);
const profile = async (browser: Browser, nickname: string) => (await open(browser, nickname)).json<Profile>();

async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  await transaction(pool, arrangePlaces);
  return { game, ana: await member(game, pool, "Ana"), zoe: await member(game, pool, "Zoé d'Or") };
}

test("a profile shows a player to the others, and nothing private", () => withSchema(async (pool) => {
  const { ana } = await ready(pool);
  await pool.query("UPDATE players SET talent_points = 400000, popularity = 60 WHERE nickname = 'Zoé d''Or'");
  const seen = await profile(ana, "Zoé d'Or");
  expect(Object.keys(seen).toSorted()).toEqual(["club", "level", "look", "nationality", "nickname", "number", "outfit", "passingStyle", "position", "rank", "record", "skills", "tacklingStyle", "talent", "trophies"]);
  expect(seen).toMatchObject({ nickname: "Zoé d'Or", look: LOOK, nationality: "FR", passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, position: "forward", skills: { shooting: 10, stamina: 10 }, talent: 20_000, rank: 1, level: 3, club: { side: 1 }, trophies: [] });
  // However the nickname is written.
  expect((await profile(ana, "zoe dor")).nickname).toBe("Zoé d'Or");
}));

test("guests and absent players have a profile without a rank", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  await guest(game, "Invité");
  expect((await profile(ana, "Invité")).rank).toBeNull();
  await pool.query("UPDATE accounts SET last_seen_at = '2026-12-20' WHERE id = (SELECT account_id FROM players WHERE nickname = 'Zoé d''Or')");
  expect((await profile(ana, "Zoé d'Or")).rank).toBeNull();
}));

test("trophies come from the newest season to the oldest, with the club of that time", () => withSchema(async (pool) => {
  const { ana } = await ready(pool);
  await pool.query("INSERT INTO seasons (starts_on, ended_at) VALUES ('2026-11-09', now()), ('2026-12-07', now())");
  await pool.query(
    `INSERT INTO trophies (account_id, season_id, kind, rank, club, stars)
     SELECT account_id, season, kind, rank, club::jsonb, 3 FROM players, (VALUES
       (1, 'podium', 2, NULL), (2, 'promoted', NULL, '{"game":"nap","side":1,"name":null,"crest":null}'), (2, 'arrivals', 1, NULL)) AS won (season, kind, rank, club)
     WHERE nickname = 'Zoé d''Or'`);
  expect((await profile(ana, "Zoé d'Or")).trophies).toEqual([
    { season: 2, kind: "arrivals", rank: 1, club: null },
    { season: 2, kind: "promoted", rank: null, club: { game: "nap", side: 1, name: null, crest: expect.objectContaining({ symbol: expect.any(String) }) } },
    { season: 1, kind: "podium", rank: 2, club: null },
  ]);
  expect((await profile(ana, "Ana")).trophies).toEqual([]);
}));

test("only players may open a profile, and an unknown one is not found", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  for (const nickname of ["Personne", "-", "%", "é".repeat(20)]) expect([nickname, (await open(ana, nickname)).statusCode]).toEqual([nickname, 404]);
  expect((await open(game.browser(), "Ana")).statusCode).toBe(401);
}));

test("a player of the game has the same profile everywhere, with what the ranking and their club say of them", () => withSchema(async (pool) => {
  const { game, ana } = await ready(pool);
  await startDay(pool, game.clock.now);
  const { players } = (await ana.send("GET", "/api/rankings/players?scope=all&from=1")).json<PlayerRanking>();
  expect(players.every(({ fictional, seat }) => fictional === (seat !== null))).toBe(true);
  const { seat, ...row } = players.find(({ fictional }) => fictional)!;
  const open = async (club: number, place: number) => (await ana.send("GET", `/api/characters/${club}/${place}`)).json<Character>();
  const seen = await open(seat!.club, seat!.place);
  expect(seen).toMatchObject({ nickname: row.nickname, position: row.position, talent: row.talent, rank: row.rank, nationality: expect.any(String), outfit: {}, club: { id: seat!.club, game: row.club.game }, season: { played: 0, scored: 0 } });
  expect(seen.look).toEqual((await open(seat!.club, seat!.place)).look);
  const { substitutes } = (await ana.send("GET", `/api/clubs/${seat!.club}`)).json<Club>();
  for (const { place, name, number, position, talent } of substitutes) expect(await open(seat!.club, place)).toMatchObject({ nickname: name, number, position, talent });
}));

test("the substitutes of a club run by players have a profile too, without a rank", () => withSchema(async (pool) => {
  const { ana } = await ready(pool);
  await pool.query("UPDATE clubs SET game = NULL, side = 1, name = 'Les Mouettes', name_key = 'lesmouettes', crest = '{}' WHERE id = (SELECT club_id FROM club_members JOIN players USING (account_id) WHERE nickname = 'Ana')");
  const club = (await ana.send("GET", "/api/me")).json<{ player: Profile }>().player.club.id;
  const { substitutes } = (await ana.send("GET", `/api/clubs/${club}`)).json<Club>();
  expect(substitutes.length).toBeGreaterThan(8);
  for (const { place, name, number, position, talent } of substitutes) {
    expect((await ana.send("GET", `/api/characters/${club}/${place}`)).json()).toMatchObject({ nickname: name, number, position, talent, rank: null, nationality: null });
  }
  for (const [address, status] of [["999999/3", 404], [`${club}/11`, 400], [`${club}/x`, 400], ["0/1", 400]]) expect((await ana.send("GET", `/api/characters/${address}`)).statusCode, `${address}`).toBe(status);
}));
