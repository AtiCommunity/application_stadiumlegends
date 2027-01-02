import { readdirSync, readFileSync } from "node:fs";
import type pg from "pg";
import { expect, test } from "vitest";
import type { Match, Me, PlayerMatch, Profile, Progress } from "../src/api.ts";
import { CLUBS } from "../src/content/clubs.ts";
import { FORMATION } from "../src/game/formation.ts";
import { WAYS } from "../src/game/actions.ts";
import { ACTIONS, type Lineup, type PlayedMatch } from "../src/game/match.ts";
import { schedule } from "../src/game/schedule.ts";
import { migrate } from "../src/db/migrate.ts";
import { readPlayer } from "../src/accounts/accounts.ts";
import { deleteOldMatches } from "../src/matches/clean.ts";
import { readMatch } from "../src/matches/read.ts";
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
  expect(me!.club).toMatchObject({ side: 1, name: null, members: 1 });
  const { id, members, open, league, shirt, ...badge } = me!.club;
  expect(shirt).toBeNull();
  const match = await latest(zoe);
  expect(match).toMatchObject({
    now: "2027-01-04T12:00:00.000Z", kickOff: "2027-01-04T12:00:00.000Z", endsAt: "2027-01-04T12:01:30.000Z",
    score: [0, 0], moments: [], halfTime: null, end: null, home: { club: badge }, you: { side: "home" },
  });
  expect(CLUBS[match.away.club.game!]).toEqual(match.away.club.crest);
  expect(match.away.club.game).not.toBe(match.home.club.game);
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
    expect(home.players[you!.place]).toMatchObject({ name: `My ${position}`, position });
    for (const side of [home, away]) expect(side.players.map((one) => one.position)).toEqual(FORMATION);
    expect(new Set([...home.players, ...away.players].map(({ name }) => name)).size).toBe(22);
    for (const side of [home, away]) expect(new Set(side.players.map(({ number }) => number)).size).toBe(11);
    const { player: me } = (await browser.send("GET", "/api/me")).json<Me>();
    expect(home.players[you!.place]!.number).toBe(me!.number);
  }
}));

test("before its time, no answer gives away a moment, the score, a grade, a reward or how much is left", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const { result } = await stored(pool);
  const { halfTime } = schedule(result.moments.map(({ minute }) => minute), 90);
  const { next: _next, ...match } = await latest(zoe);
  const early = JSON.stringify([match, await progressOf(zoe)]);
  expect(early).not.toMatch(/"(grades|strength|result|final|reward":\{|actor)/);
  let seen = 0;
  for (let second = 0; second < 90; second += 2) {
    const match = await latest(zoe);
    expect(match.end).toBeNull();
    expect(match.moments).toEqual(result.moments.slice(0, match.moments.length));
    expect(match.moments.length).toBeGreaterThanOrEqual(seen);
    expect(match.moments.length).toBeLessThanOrEqual(seen + 1);
    // Many moments before it push half-time past the middle of the match.
    expect(match.halfTime).toBe(Date.parse(match.now) >= Date.parse(match.kickOff) + halfTime * 1000 ? result.halfTime : null);
    for (const side of [0, 1] as const) {
      expect(match.score[side]).toBe(match.moments.filter((one) => one.action === "goal" && one.side === (side === 0 ? "home" : "away")).length);
    }
    // Who attacks next is known ahead, never how it ends.
    const coming = result.moments[match.moments.length];
    expect(match.next).toEqual(coming ? { side: coming.side, actor: coming.actor, ...(coming.kind && { kind: coming.kind }), ...(coming.foul && { foul: coming.foul }), at: expect.any(String) } : null);
    if (coming) expect(Date.parse(match.next!.at)).toBeGreaterThan(Date.parse(match.now));
    seen = match.moments.length;
    game.wait(2 * SECOND);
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
  expect(match.end).toMatchObject({ line: result.final, grades: result.grades, possession: result.possession, duels: result.duels });
}));

test("coins and popularity are credited once after the final whistle, whatever the number of tabs", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(89 * SECOND);
  expect(await collect(zoe)).toMatchObject({ coins: 100, popularity: { points: 0 }, match: { settled: false } });
  game.wait(SECOND);
  const { end } = await latest(zoe);
  const answers = await Promise.all(Array.from({ length: 5 }, () => collect(zoe)));
  for (const answer of answers) {
    expect(answer).toMatchObject({ coins: 100 + end!.reward!.coins, popularity: { points: end!.reward!.popularity }, match: { settled: true } });
  }
  expect((await pool.query("SELECT amount FROM ledger WHERE reason = 'match'")).rows).toEqual([{ amount: end!.reward!.coins }]);
}));

test("a finished match counts once in the record, before and after it is settled, and when it is deleted", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const none = { won: 0, drawn: 0, lost: 0, goals: 0, shots: 0, saves: 0, blocks: 0, cleanSheets: 0, duelsWon: 0, passes: 0, dribbles: 0 };
  const shown = async () => [(await progressOf(zoe)).record, (await zoe.send("GET", "/api/players/Zo%C3%A9")).json<Profile>().record];
  game.wait(89 * SECOND);
  // Nothing gives the score away.
  expect(await shown()).toEqual([none, none]);
  game.wait(SECOND);
  const { score, you, moments, end } = await latest(zoe);
  const [own, other] = you!.side === "home" ? score : [score[1], score[0]];
  const attacks = moments.filter((moment) => moment.side === you!.side && moment.actor === you!.place && moment.action !== "block");
  const record = {
    ...none, won: Number(own! > other!), drawn: Number(own === other), lost: Number(own! < other!),
    goals: attacks.filter(({ action }) => action === "goal").length, shots: attacks.length,
    // Any player can block, a forward too.
    blocks: moments.filter((moment) => moment.side !== you!.side && moment.rival === you!.place && moment.action === "block").length,
    duelsWon: end!.duels![you!.side === "home" ? 0 : 1][you!.place]![0],
    passes: attacks.filter(({ way }) => way === "pass").length, dribbles: attacks.filter(({ way }) => way === "dribble").length,
  };
  expect(await shown()).toEqual([record, record]);
  await Promise.all(Array.from({ length: 3 }, () => collect(zoe)));
  expect(await shown()).toEqual([record, record]);
  game.wait(15);
  await deleteOldMatches(pool, game.clock.now);
  expect(await count(pool, "matches")).toBe(0);
  expect(await shown()).toEqual([record, record]);
}));

test("the last matches of a player are told to everybody, once over and as long as they can be opened", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const other = game.browser();
  await other.send("POST", "/api/player", player("Rival"));
  const seen = async (nickname = "zo%C3%A9") => (await other.send("GET", `/api/players/${nickname}/matches`)).json<{ matches: PlayerMatch[] }>().matches;
  game.wait(179 * SECOND);
  expect(await seen()).toEqual([]);
  game.wait(SECOND);
  const { id, kickOff, score, away, end, you } = await latest(zoe);
  expect(await seen()).toEqual([{ match: id, at: kickOff, league: false, home: true, opponent: away.club, score, grade: end!.grades[0][you!.place] }]);
  await pool.query("UPDATE match_players SET side = 'away' WHERE match_id = $1", [id]);
  expect((await seen())[0]).toMatchObject({ home: false, score: score.toReversed(), grade: end!.grades[1][you!.place] });
  expect(await seen("nobody")).toEqual([]);
  game.wait(15);
  expect(await seen()).toEqual([]);
}));

test("matches from before the record count in it as they do now", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const players = [];
  for (const position of ["goalkeeper", "defender", "midfielder", "forward"]) {
    for (let number = 0; number < 4; number++) {
      const browser = game.browser();
      await browser.send("POST", "/api/player", { ...player(`My ${position} ${number}`), position });
      players.push(browser);
    }
  }
  // Everybody does a bit of everything, and not as often as their neighbour.
  const moments = (["home", "away"] as const).flatMap((side) => ACTIONS.flatMap((action, often) =>
    Array.from({ length: 11 }, (_, actor) => Array.from({ length: 1 + (actor + often) % 3 }, () => ({ minute: 1, side, action, line: 0, actor, rival: 10 - actor, way: WAYS[actor % 3] }))).flat()));
  await pool.query("UPDATE matches SET result = jsonb_set(result, '{moments}', $1)", [JSON.stringify(moments)]);
  game.wait(90 * SECOND);
  for (const browser of players) await collect(browser);
  const kept = async () => (await pool.query("SELECT account_id, won, drawn, lost, goals, shots, saves, blocks, clean_sheets, duels_won, passes, dribbles FROM players ORDER BY account_id")).rows;
  const before = await kept();
  for (const figure of ["goals", "shots", "saves", "blocks", "duels_won", "passes", "dribbles"]) expect(before.some((row) => row[figure] > 0), figure).toBe(true);
  await pool.query("ALTER TABLE players DROP won, DROP drawn, DROP lost, DROP goals, DROP shots, DROP saves, DROP blocks, DROP clean_sheets, DROP duels_won, DROP passes, DROP dribbles");
  await pool.query("DELETE FROM schema_migrations WHERE name IN ('031_match_record.sql', '046_career_figures.sql')");
  await migrate(pool);
  expect(await kept()).toEqual(before);
}));

test("whoever leaves before the end is paid on their next visit", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(3);
  expect((await progressOf(zoe)).match).toMatchObject({ settled: false });
  expect((await collect(zoe)).coins).toBeGreaterThanOrEqual(120);
}));

test("a match stays as it was played when its player changes look or position", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(90 * SECOND);
  const before = await latest(zoe);
  const look = { ...LOOK, nose: 2 };
  await zoe.send("PATCH", "/api/player", { position: "goalkeeper", look });
  // Only their face follows.
  before.home.players[before.you!.place]!.drawn!.look = look;
  expect(await latest(zoe)).toEqual(before);
}));

test("real players have their face, the others have none", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  const lou = game.browser();
  await lou.send("POST", "/api/player", player("Lou"));
  const { id, you } = await latest(zoe);
  // Everybody who watches sees the same faces.
  const { home, away } = (await lou.send("GET", `/api/matches/${id}`)).json<Match>();
  expect(home.players[you!.place]!.drawn).toEqual({ look: LOOK });
  expect([...home.players, ...away.players].filter(({ drawn }) => drawn)).toHaveLength(1);
  // A finished match can be watched again.
  game.wait(90 * SECOND);
  expect((await latest(zoe)).home.players[you!.place]!.drawn).toBeTruthy();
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

test("matches are removed after 14 days, and those who have not come back since are paid", () => withSchema(async (pool) => {
  const { game, zoe } = await hired(pool);
  game.wait(13);
  expect(await deleteOldMatches(pool, game.clock.now)).toBe(0);
  game.wait(2);
  await deleteOldMatches(pool, game.clock.now);
  expect((await progressOf(zoe)).coins).toBeGreaterThan(100);
  expect([await count(pool, "matches"), await count(pool, "match_players")]).toEqual([0, 0]);
}));

/** Applies the migrations up to this one, as an older version of the game did. */
async function olderVersion(pool: pg.Pool, last: string) {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)");
  const folder = new URL("../src/db/migrations/", import.meta.url);
  const done = (await pool.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map(({ name }) => name);
  for (const name of readdirSync(folder).toSorted()) {
    if (name > last || done.includes(name)) continue;
    await pool.query(readFileSync(new URL(name, folder), "utf8"));
    await pool.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
  }
}

test("players and matches of older versions find their clubs again", () => withSchema(async (pool) => {
  await olderVersion(pool, "005_z");
  await pool.query("INSERT INTO accounts (created_at, last_seen_at) VALUES ('2027-01-01', '2027-01-04')");
  await pool.query(
    `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
     SELECT id, 'Zoé', 'zoe', 'forward', '{}', created_at, 1000, 100, 100, '2027-01-01', 10, 10, 10, 10, 10 FROM accounts`);
  await olderVersion(pool, "006_z");
  const { rows: [old] } = await pool.query<{ account_id: number; club: string }>("SELECT account_id, club FROM players");
  await pool.query(
    `INSERT INTO matches (kind, kick_off, ends_at, home_club, away_club, home, away, result)
     VALUES ('welcome', '2027-01-04T11:00:00Z', '2027-01-04T11:01:00Z', $1, 'mud', '{"players":[]}', '{"players":[]}',
       '{"moments":[],"opening":0,"halfTime":0,"final":0,"grades":[[],[]],"score":[0,0]}')`, [old!.club]);
  await migrate(pool);

  const badge = (id: string) => ({ game: id, side: 1, name: null, crest: CLUBS[id] });
  expect((await readPlayer(pool, old!.account_id))!.club).toEqual({ id: expect.any(Number), members: 1, open: true, league: expect.any(Object), shirt: null, ...badge(old!.club) });
  const { rows } = await pool.query("SELECT hired, joined_at FROM club_members");
  expect(rows).toEqual([{ hired: true, joined_at: new Date("2027-01-01") }]);
  const match = await readMatch(pool, old!.account_id, 1, new Date("2027-01-04T12:00:00Z"));
  expect([match!.home.club, match!.away.club]).toEqual([badge(old!.club), badge("mud")]);
  expect(match!.end).toMatchObject({ possession: null, duels: null });
  expect((await pool.query("SELECT game FROM clubs ORDER BY game")).rows.map(({ game }) => game)).toEqual(Object.keys(CLUBS).toSorted());
}));
