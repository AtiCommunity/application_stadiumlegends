import type pg from "pg";
import { expect, test } from "vitest";
import type { ClubRanking, PlayerRanking, Progress } from "../src/api.ts";
import { transaction } from "../src/db/pool.ts";
import { arrangePlaces } from "../src/leagues/places.ts";
import { turnSeason } from "../src/leagues/seasons.ts";
import { startDay } from "../src/rankings/daily.ts";
import { type Browser, guest, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame, train } from "./helpers/game.ts";

const ranking = async (browser: Browser, query = "scope=all") => (await browser.send("GET", `/api/rankings/players?${query}`)).json<PlayerRanking>();
const progress = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>();
const standing = async (browser: Browser) => (await progress(browser)).standing!;
const names = ({ players }: PlayerRanking) => players.map(({ nickname }) => nickname);
/** So many talent points: 20 make one of talent. */
const worth = (pool: pg.Pool, nickname: string, talent: number, popularity = 0) =>
  pool.query("UPDATE players SET talent_points = $2 * 20, popularity = $3 WHERE nickname = $1", [nickname, talent, popularity]);

/** Three signed players, without the fictional ones. */
async function ready(pool: pg.Pool) {
  const game = await startGame(pool, { testMode: true });
  const [zoe, ada, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Ada"), await member(game, pool, "Bob")];
  await worth(pool, "Zoé", 60);
  await worth(pool, "Ada", 80, 5);
  await worth(pool, "Bob", 80, 9);
  return { game, zoe, ada, bob };
}

test("players are ranked by talent, then popularity, as soon as a training ends", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  const first = await ranking(zoe);
  expect(first).toMatchObject({ from: 1, total: 3, you: { rank: 3 } });
  expect(first.players.map(({ rank, nickname, talent, you }) => [rank, nickname, talent, you])).toEqual([[1, "Bob", 80, false], [2, "Ada", 80, false], [3, "Zoé", 60, true]]);
  expect(first.players[0]).toMatchObject({ position: "forward", fictional: false, club: { side: 1, name: null, crest: { symbol: expect.any(String) } } });
  expect(JSON.stringify(first)).not.toMatch(/account|mail|seen|popularity/i);

  await pool.query("UPDATE players SET shooting = 30, heading = 20, dribbling = 20, sprint = 20, stamina = 20 WHERE nickname = 'Zoé'");
  await train(pool, zoe, "shooting");
  await worth(pool, "Ada", (await progress(zoe)).talent, 1);
  await worth(pool, "Bob", 0);
  expect((await standing(zoe)).rank).toBe(2);
  game.wait(1);
  await zoe.send("POST", "/api/progress/collect");
  expect((await standing(zoe)).rank).toBe(1);
}));

test("guests and players absent for 8 days are not ranked; coming back or signing is enough", () => withSchema(async (pool) => {
  const { game, zoe, ada } = await ready(pool);
  await guest(game, "Gus");
  await worth(pool, "Gus", 500);
  game.wait(8);
  expect(names(await ranking(zoe))).toEqual(["Zoé"]);
  await ada.send("GET", "/api/me");
  expect(names(await ranking(zoe))).toEqual(["Ada", "Zoé"]);
  await pool.query("UPDATE accounts SET email = 'gus@mail.example', password_hash = 'none', last_seen_at = $1 WHERE email IS NULL", [game.clock.now]);
  expect(names(await ranking(zoe))).toEqual(["Gus", "Ada", "Zoé"]);
}));

test("the rival is the one just above, with the gap to close; the first has none", () => withSchema(async (pool) => {
  const { zoe, ada, bob } = await ready(pool);
  expect(await standing(zoe)).toEqual({ rank: 3, change: null, rival: { nickname: "Ada", talent: 80, gap: 20 }, guest: false });
  // The same talent: popularity makes the difference.
  expect((await standing(ada)).rival).toEqual({ nickname: "Bob", talent: 80, gap: 0 });
  expect(await standing(bob)).toMatchObject({ rank: 1, rival: null });
}));

test("the change is counted since the start of the day; someone new has none", () => withSchema(async (pool) => {
  const { game, zoe, ada } = await ready(pool);
  expect((await Promise.all([1, 2, 3].map(() => startDay(pool, game.clock.now)))).toSorted()).toEqual([false, false, true]);
  await worth(pool, "Zoé", 90);
  expect((await standing(zoe)).change).toBe(2);
  expect((await standing(ada)).change).toBe(-1);
  const neo = await member(game, pool, "Neo");
  expect((await standing(neo)).change).toBeNull();
  game.wait(1);
  expect(await startDay(pool, game.clock.now)).toBe(true);
  expect([(await standing(zoe)).change, (await standing(neo)).change]).toEqual([0, 0]);
  expect((await pool.query("SELECT day::text FROM game_days")).rows).toEqual([{ day: "2027-01-05" }]);
}));

test("the ranking of the season only holds players who arrived during the same one", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  await turnSeason(pool, game.clock.now);
  game.wait(28);
  await turnSeason(pool, game.clock.now);
  const [neo, max] = [await member(game, pool, "Neo"), await member(game, pool, "Max")];
  await worth(pool, "Max", 51);
  await zoe.send("GET", "/api/me");
  expect(names(await ranking(neo, "scope=season"))).toEqual(["Max", "Neo"]);
  expect((await ranking(neo, "scope=season")).you).toMatchObject({ rank: 2, rival: { nickname: "Max", gap: 1 }, change: null });
  expect(names(await ranking(max))).toEqual(["Zoé", "Max", "Neo"]);
  expect(names(await ranking(zoe, "scope=season"))).toEqual(["Zoé"]);
}));

test("fictional players are marked, follow the median every day, and are in the ranking of the season", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  await transaction(pool, arrangePlaces);
  expect((await ranking(zoe)).total).toBe(3);
  await startDay(pool, game.clock.now);
  const first = await ranking(zoe);
  expect(first.total).toBe(3 + 48 * 11);
  const range = async () => (await pool.query("SELECT min(talent_points) / 20 AS low, max(talent_points) / 20 AS high FROM fictional_players")).rows[0];
  // The median is 80: from 40% to 120%.
  const { low, high } = await range();
  expect(low).toBeGreaterThanOrEqual(32);
  expect(high).toBeLessThanOrEqual(96);
  const fictional = (await ranking(zoe, "from=1")).players.find((player) => player.fictional)!;
  expect(fictional).toMatchObject({ you: false, nickname: expect.any(String), position: expect.any(String), club: { name: null, game: expect.any(String) } });
  expect((await ranking(zoe, "scope=season")).total).toBe(3 + 48 * 11);

  await pool.query("UPDATE players SET talent_points = talent_points * 2");
  expect(await range()).toEqual({ low, high });
  game.wait(1);
  await startDay(pool, game.clock.now);
  expect((await range()).high).toBeGreaterThan(high * 1.9);
}));

test("hiding the players of the game ranks the real ones between themselves, in every ranking", () => withSchema(async (pool) => {
  const { game, zoe, bob } = await ready(pool);
  await transaction(pool, arrangePlaces);
  await startDay(pool, game.clock.now);
  await worth(pool, "Zoé", 1);
  expect((await ranking(zoe)).you!.rank).toBe(3 + 48 * 11);
  for (const query of ["players?scope=all&", "players?scope=season&", "nation?"]) {
    const page = (await zoe.send("GET", `/api/rankings/${query}fictional=hidden`)).json<PlayerRanking>();
    expect([names(page), page.total], query).toEqual([["Bob", "Ada", "Zoé"], 3]);
    expect(page.you, query).toEqual({ rank: 3, change: null, rival: { nickname: "Ada", talent: 80, gap: 79 }, guest: false });
  }
  expect((await zoe.send("GET", "/api/rankings/players?fictional=maybe")).statusCode).toBe(400);

  const clubs = async (query: string) => (await bob.send("GET", `/api/rankings/clubs${query}`)).json<ClubRanking>();
  const { rows: [real] } = await pool.query<{ clubs: number }>("SELECT count(DISTINCT club_id)::int AS clubs FROM club_members");
  const shown = await clubs("?fictional=hidden");
  expect([shown.total, shown.clubs.length]).toEqual([real!.clubs, real!.clubs]);
  expect(shown.clubs[shown.yours! - 1]).toBeDefined();
  expect((await clubs("")).total).toBe(48);
}));

test("changing position changes the rank at once", () => withSchema(async (pool) => {
  const { zoe } = await ready(pool);
  await pool.query("UPDATE players SET shooting = 10, heading = 10, dribbling = 10, sprint = 10, stamina = 10, reflexes = 200 WHERE nickname = 'Zoé'");
  expect((await standing(zoe)).rank).toBe(3);
  await zoe.send("PATCH", "/api/player", { position: "goalkeeper" });
  expect((await standing(zoe)).rank).toBe(1);
}));

test("each position has its own ranking, where only those who play there have a rank", () => withSchema(async (pool) => {
  const { game, zoe, bob } = await ready(pool);
  await transaction(pool, arrangePlaces);
  await startDay(pool, game.clock.now);
  await bob.send("PATCH", "/api/player", { position: "defender" });
  await pool.query("UPDATE players SET talent_points = 1600");
  await worth(pool, "Zoé", 70);
  const forwards = await ranking(zoe, "position=forward&fictional=hidden");
  expect([names(forwards), forwards.total]).toEqual([["Ada", "Zoé"], 2]);
  expect(forwards.you).toEqual({ rank: 2, change: null, rival: { nickname: "Ada", talent: 80, gap: 10 }, guest: false });
  const defenders = await ranking(zoe, "position=defender&from=1");
  expect(defenders.you).toBeNull();
  expect(new Set(defenders.players.map(({ position }) => position))).toEqual(new Set(["defender"]));
  expect(defenders.total).toBeGreaterThan(48);
  const nation = (await zoe.send("GET", "/api/rankings/nation?country=FR&position=goalkeeper&fictional=hidden")).json<PlayerRanking>();
  expect([nation.total, nation.nation!.countries]).toEqual([0, []]);
  expect((await zoe.send("GET", "/api/rankings/players?position=striker")).statusCode).toBe(400);
}));

test("a name is found wherever it is ranked, and a club too", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  await transaction(pool, arrangePlaces);
  await startDay(pool, game.clock.now);
  await worth(pool, "Ada", 1);
  const far = await ranking(zoe, "name=ada");
  expect(far).toMatchObject({ from: 501, found: 3 + 48 * 11 });
  expect(far.players[far.found! - far.from]!.nickname).toBe("Ada");
  // Without the accent, and by its beginning.
  const close = await ranking(zoe, "name=ZO&fictional=hidden");
  expect(close.players[close.found! - 1]!.nickname).toBe("Zoé");
  const { rows: [someone] } = await pool.query<{ name: string }>("SELECT name FROM fictional_players ORDER BY length(name) DESC LIMIT 1");
  const fictional = await ranking(zoe, `name=${encodeURIComponent(someone!.name.toUpperCase())}`);
  expect(fictional.players[fictional.found! - fictional.from]!.nickname).toBe(someone!.name);
  for (const name of ["Nobody at all", "%", "_", "%25"]) expect((await ranking(zoe, `name=${encodeURIComponent(name)}`)).found, name).toBeNull();
  expect((await ranking(zoe)).found).toBeUndefined();

  const clubs = async (query: string) => (await zoe.send("GET", `/api/rankings/clubs?${query}`)).json<ClubRanking>();
  const { clubs: [, second] } = await clubs("from=1");
  expect((await clubs(`club=${second!.id}`)).found).toBe(2);
  expect((await clubs("club=999999")).found).toBeNull();
}));

test("a guest gets the rank they would have, and nobody sees them", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  const gus = await guest(game, "Gus");
  await worth(pool, "Gus", 70);
  expect(await standing(gus)).toEqual({ rank: 3, change: null, rival: { nickname: "Ada", talent: 80, gap: 10 }, guest: true });
  const seen = await ranking(gus);
  expect([names(seen), seen.total, seen.you!.rank]).toEqual([["Bob", "Ada", "Zoé"], 3, 3]);
  expect((await standing(zoe)).rank).toBe(3);
}));

test("5,000 players: a page, and the rank on the home screen, in less than 100 ms", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  await transaction(pool, arrangePlaces);
  await pool.query("INSERT INTO accounts (created_at, last_seen_at, email, password_hash) SELECT '2027-01-04', '2027-01-04', 'x' || n || '@mail.example', 'none' FROM generate_series(1, 5000) n");
  await pool.query(
    `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
     SELECT id, 'Fan ' || id, 'fan' || id, 'defender', '{}', created_at, 1000 + id * 7 % 3000, 0, 100, '2027-01-04', 10, 10, 10, 10, 10 FROM accounts WHERE email LIKE 'x%'`);
  await pool.query("INSERT INTO clubs (game, side) SELECT 'nap', 100 + n FROM generate_series(1, 452) n");
  await pool.query(
    `INSERT INTO club_members (account_id, club_id, hired, joined_at)
     SELECT account_id, (ARRAY(SELECT id FROM clubs ORDER BY id))[1 + account_id % 500], true, created_at FROM players WHERE nickname LIKE 'Fan %'`);
  await pool.query("ANALYZE");
  await startDay(pool, game.clock.now);
  const spent = async (action: () => Promise<unknown>) => {
    const times = [];
    for (let time = 0; time < 5; time++) {
      const start = performance.now();
      await action();
      times.push(performance.now() - start);
    }
    return times.toSorted((a, b) => a - b)[2]!;
  };
  const middle = await ranking(zoe);
  expect(middle.players).toHaveLength(50);
  expect(middle.players.some(({ you }) => you)).toBe(true);
  const times = [await spent(() => ranking(zoe)), await spent(() => ranking(zoe, "scope=season&from=2000")), await spent(() => progress(zoe))];
  console.info("page, page of the season, progress, in ms:", times.map(Math.round).join(" "));
  for (const time of times) expect(time).toBeLessThan(100);
}), 60_000);

test("a strange page or scope is refused, and a page after the last one is empty", () => withSchema(async (pool) => {
  const { zoe } = await ready(pool);
  for (const query of ["scope=friends", "from=0", "from=-1", "from=x"]) expect((await zoe.send("GET", `/api/rankings/players?${query}`)).statusCode, query).toBe(400);
  expect((await ranking(zoe, "from=900")).players).toEqual([]);
}));

test("the players of one nationality are ranked between themselves, and another country can be read", () => withSchema(async (pool) => {
  const { game, zoe, ada } = await ready(pool);
  await transaction(pool, arrangePlaces);
  await startDay(pool, game.clock.now);
  await ada.send("PATCH", "/api/player", { nationality: "SN" });
  const { rows: [origins] } = await pool.query<{ missing: number }>("SELECT count(*)::int AS missing FROM fictional_players WHERE nationality IS NULL");
  expect(origins!.missing).toBe(0);
  await pool.query("UPDATE fictional_players SET nationality = 'JP'");
  await pool.query("UPDATE fictional_players SET nationality = 'FR', talent_points = 1400 WHERE (club_id, place) = (SELECT min(club_id), 0 FROM fictional_players)");
  const nation = async (browser: Browser, query = "") => (await browser.send("GET", `/api/rankings/nation${query}`)).json<PlayerRanking>();
  const countries = [{ code: "FR", players: 3 }, { code: "JP", players: 48 * 11 - 1 }, { code: "SN", players: 1 }];

  const own = await nation(zoe);
  // Nobody from elsewhere. The player of the game has 70 of talent.
  expect(own.players.map(({ nickname, fictional }) => (fictional ? "game" : nickname))).toEqual(["Bob", "game", "Zoé"]);
  expect(own).toMatchObject({ total: 3, nation: { country: "FR", countries } });
  expect(own.you).toEqual({ rank: 3, change: null, rival: { nickname: own.players[1]!.nickname, talent: 70, gap: 10 }, guest: false });
  expect((await nation(zoe, "?fictional=hidden")).nation!.countries).toEqual([{ code: "FR", players: 2 }, { code: "SN", players: 1 }]);
  const other = await nation(zoe, "?country=SN");
  expect(names(other)).toEqual(["Ada"]);
  expect(other).toMatchObject({ you: null, nation: { country: "SN", countries } });
  expect(await nation(zoe, "?country=IT")).toMatchObject({ total: 0, players: [], you: null, nation: { country: "IT" } });
  expect((await zoe.send("GET", "/api/rankings/nation?country=ZZ")).statusCode).toBe(400);

  await pool.query("UPDATE players SET nationality = NULL WHERE nickname = 'Zoé'");
  expect(await nation(zoe)).toEqual({ from: 1, total: 0, you: null, players: [], nation: { country: null, countries: [{ ...countries[0]!, players: 2 }, ...countries.slice(1)] } });
  // Without a nationality, they stay in the ranking of everybody.
  expect((await standing(zoe)).rank).toBeGreaterThan(0);
  expect(names(await ranking(zoe))).toContain("Zoé");
}));
