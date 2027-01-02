import type pg from "pg";
import { expect, test } from "vitest";
import type { Club, Match, Progress } from "../src/api.ts";
import { transaction } from "../src/db/pool.ts";
import { deleteAccount } from "../src/accounts/permanent.ts";
import { FORMATION } from "../src/game/formation.ts";
import { type Lineup } from "../src/game/match.ts";
import { talentPoints } from "../src/game/skills.ts";
import { deleteOldMatches } from "../src/matches/clean.ts";
import { arrangePlaces } from "../src/leagues/places.ts";
import { playNow } from "../src/matches/friendlies.ts";
import { playKickOff } from "../src/matches/kickoff.ts";
import { readSides } from "../src/matches/teams.ts";
import { type Browser, clubOf, code, crowd, found, type Game, guest, join, leave, me, member } from "./helpers/clubs.ts";
import { startDay } from "../src/rankings/daily.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

interface Stored { id: number; kick_off: Date; ends_at: Date; home_club: { game: string | null; name: string | null }; away_club: Stored["home_club"]; home: Lineup; away: Lineup }
const friendlies = async (pool: pg.Pool) => (await pool.query<Stored>("SELECT * FROM matches WHERE kind = 'friendly' ORDER BY id")).rows;
const latest = async (browser: Browser) => (await browser.send("GET", "/api/matches/latest")).json<Match>();
const collect = async (browser: Browser) => (await browser.send("POST", "/api/progress/collect")).json<Progress>();
const at = (game: Game, time: string) => {
  game.clock.now = new Date(time);
  return game.clock.now;
};
/** Zoé's club, whose match kicks off at 14:00 in Paris, one hour after the clock of the tests. */
async function ready(pool: pg.Pool) {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  // The kick-off of 10:00 is over before anyone arrives.
  await playKickOff(pool, new Date("2027-01-04T09:00:00Z"));
  await pool.query("DELETE FROM matches");
  return { game, zoe, id };
}
const TWO = "2027-01-04T13:00:00Z";

test("every club with an active member plays once, against another; an odd one meets a club run by the game", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  const all = [zoe];
  for (const name of ["Ada", "Bob", "Dan", "Eve"]) {
    const browser = await member(game, pool, name);
    expect((await found(browser, `Club of ${name}`)).statusCode).toBe(201);
    all.push(browser);
  }
  expect(await playKickOff(pool, at(game, TWO))).toBe(3);
  const matches = await friendlies(pool);
  const clubs = matches.flatMap(({ home_club: home, away_club: away }) => [home.game ?? home.name, away.game ?? away.name]);
  expect(new Set(clubs).size).toBe(6);
  for (const browser of all) {
    const { club } = await me(browser);
    expect(clubs).toContain(club.game ?? club.name);
    const match = await latest(browser);
    expect(match).toMatchObject({ kickOff: "2027-01-04T13:00:00.000Z", endsAt: "2027-01-04T13:05:00.000Z", score: [0, 0], moments: [], end: null });
    expect(match[match.you!.side].players[match.you!.place]!.name).toBe((await me(browser)).nickname);
  }
  for (const { home, away } of matches) {
    for (const side of [home, away]) {
      expect(new Set(side.players.map(({ name }) => name)).size).toBe(11);
      expect(side.players.map(({ position }) => position)).toEqual(FORMATION);
    }
  }
}));

test("members absent for 7 days are not selected, and their club alone does not play", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  await crowd(pool, id, 3);
  await guest(game, "Gone");
  game.wait(7.1);
  await zoe.send("GET", "/api/me");
  const now = new Date(game.clock.now.getTime() + 3_600_000);
  expect(await playKickOff(pool, now)).toBe(1);
  const [{ home, away }] = await friendlies(pool) as [Stored];
  const names = [...home.players, ...away.players].map(({ name }) => name);
  expect(names).toContain("Zoé");
  expect(names.filter((name) => name.startsWith("Fan ") || name === "Gone")).toEqual([]);
}));

test("two servers, or a restart, play a kick-off once", () => withSchema(async (pool) => {
  const { game } = await ready(pool);
  const now = at(game, TWO);
  expect((await Promise.all([playKickOff(pool, now), playKickOff(pool, now), playKickOff(pool, now)])).toSorted()).toEqual([0, 0, 1]);
  expect(await playKickOff(pool, new Date("2027-01-04T16:59:59Z"))).toBe(0);
  expect(await playKickOff(pool, new Date("2027-01-04T17:00:00Z"))).toBe(1);
}));

test("after a day of interruption, only the latest kick-off is played", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  await playKickOff(pool, at(game, "2027-01-05T18:30:00Z"));
  const matches = await friendlies(pool);
  expect(matches.map(({ kick_off: time }) => time.toISOString())).toEqual(["2027-01-05T17:00:00.000Z"]);
  expect((await latest(zoe)).end).not.toBeNull();
}));

test("empty places: substitutes half as good as the best member in a club run by players, players around the usual level in the others", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  await pool.query("UPDATE players SET shooting = 60, heading = 60, dribbling = 60, sprint = 60, stamina = 60, talent_points = 6000");
  await playKickOff(pool, at(game, TWO));
  const [{ home_club: homeClub, home, away }] = await friendlies(pool) as [Stored];
  const [own, other] = homeClub.name === "Les Bidons" ? [home, away] : [away, home];
  const { you } = await latest(zoe);
  own.players.forEach(({ strength }, place) => expect(strength).toBe(place === you!.place ? 300 : 150));
  // The same ones come back for the next match.
  const names = (players: Lineup["players"]) => players.filter((_, place) => place !== you!.place).map(({ name }) => name);
  await playKickOff(pool, at(game, "2027-01-04T17:00:00Z"));
  const next = (await friendlies(pool)).at(-1)!;
  expect(names((next.home_club.name === "Les Bidons" ? next.home : next.away).players)).toEqual(names(own.players));
  for (const { strength } of other.players) {
    expect(strength).toBeGreaterThanOrEqual(120);
    expect(strength).toBeLessThanOrEqual(360);
  }
}));

test("the line-up of the captains is the one that plays, with the gear and the drink of the kick-off", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  const zoeId = (await clubOf(zoe)).people[0]!.id;
  await pool.query("INSERT INTO owned_items (account_id, item, worn, bought_at) VALUES ($1, 'bin-bag', true, now())", [zoeId]);
  await pool.query(`UPDATE players SET drinks = '{"match": {"id": "triple-coffee", "until": "2027-01-05T00:00:00Z"}}' WHERE account_id = $1`, [zoeId]);
  await zoe.send("PUT", "/api/club/lineup", { places: [zoeId, ...Array.from({ length: 10 }, () => null)] });
  const expected = (await clubOf(zoe)).inside!.lineup[0]!.strength;
  expect(expected).toBeGreaterThan(50);
  await playKickOff(pool, at(game, TWO));
  expect((await latest(zoe)).you!.place).toBe(0);
  const [{ home_club: homeClub, home, away }] = await friendlies(pool) as [Stored];
  expect(Math.floor((homeClub.name === "Les Bidons" ? home : away).players[0]!.strength)).toBe(expected);
  // The engine gets the same thing skill by skill, the members of the crowd included, and no reader of the match does.
  for (const { position, strength, skills } of [...home.players, ...away.players].filter(({ skills }) => skills)) expect(talentPoints(skills!, position) / 20).toBeCloseTo(strength);
  expect((homeClub.name === "Les Bidons" ? home : away).players[0]!.skills).toBeTruthy();
  expect(JSON.stringify(await latest(zoe))).not.toMatch(/"(skills|strength)"/);
}));

test("whoever leaves during the match is still paid, once; whoever deletes their account leaves no name", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  const bob = await member(game, pool, "Bob");
  await join(bob, id);
  const before = (await collect(zoe)).coins;
  await playKickOff(pool, at(game, TWO));
  await deleteAccount(pool, (await clubOf(bob)).people.find(({ nickname }) => nickname === "Bob")!.id);
  await leave(zoe);
  expect((await collect(zoe)).coins).toBe(before);
  at(game, "2027-01-04T13:05:00Z");
  const { coins, match } = await collect(zoe);
  expect([20, 25, 30]).toContain(coins - before);
  expect(match!.settled).toBe(true);
  expect((await collect(zoe)).coins).toBe(coins);
  expect(JSON.stringify(await friendlies(pool))).not.toContain("Bob");
}));

test("the stadium makes its side stronger at home, and only there", () => withSchema(async (pool) => {
  const { game } = await ready(pool);
  await member(game, pool, "Ada");
  await pool.query("UPDATE clubs SET stadium = 80");
  await playKickOff(pool, at(game, TWO));
  const strengths = (side: Stored["home"], name: string) => side.players.filter((player) => player.name === name).map(({ strength }) => strength);
  let seen = 0;
  for (const { home, away } of await friendlies(pool)) for (const name of ["Zoé", "Ada"]) {
    for (const strength of strengths(home, name)) expect(strength).toBeCloseTo(70);
    for (const strength of strengths(away, name)) expect(strength).toBe(50);
    for (const { skills } of home.players.filter((player) => player.name === name)) expect(skills!.stamina).toBeCloseTo(14);
    seen += strengths(home, name).length + strengths(away, name).length;
  }
  expect(seen).toBe(2);
}));

test("without a season, the progress announces a friendly at the next kick-off", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  expect((await collect(zoe)).nextMatch).toEqual({ at: "2027-01-04T13:00:00.000Z", league: false, opponent: null });
  at(game, TWO);
  expect((await collect(zoe)).nextMatch.at).toBe("2027-01-04T17:00:00.000Z");
}));

test("old kick-offs are forgotten with their matches", () => withSchema(async (pool) => {
  await ready(pool);
  await deleteOldMatches(pool, new Date("2027-01-20T12:00:00Z"));
  expect((await pool.query("SELECT 1 FROM kick_offs")).rowCount).toBe(0);
}));

test("500 clubs are played in under five seconds", () => withSchema(async (pool) => {
  const { game } = await ready(pool);
  await pool.query(
    `INSERT INTO clubs (name, name_key, crest) SELECT 'Club ' || n, 'club' || n, '{"shape":0,"colours":0,"symbol":"goat"}' FROM generate_series(1, 499) n`);
  await pool.query("INSERT INTO accounts (created_at, last_seen_at) SELECT '2027-01-04', '2027-01-04' FROM generate_series(1, 4990)");
  await pool.query(
    `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
     SELECT id, 'Fan ' || id, 'fan' || id, (ARRAY['goalkeeper', 'defender', 'midfielder', 'forward'])[1 + id % 4], '{}', created_at, 1000, 0, 100, '2027-01-04', 10 + id % 50, 10, 10, 10, 10
     FROM accounts WHERE id > 1`);
  await pool.query(
    `INSERT INTO club_members (account_id, club_id, hired, joined_at)
     SELECT account_id, (SELECT min(id) FROM clubs WHERE name = 'Club 1') + account_id % 499, false, created_at FROM players WHERE account_id > 1`);
  const start = performance.now();
  expect(await playKickOff(pool, at(game, TWO))).toBe(250);
  expect(performance.now() - start).toBeLessThan(5000);
  expect(Number((await pool.query("SELECT count(*) FROM match_players")).rows[0].count)).toBeGreaterThan(4900);
}), 30_000);

const ask = (browser: Browser, id: number) => browser.send("POST", `/api/clubs/${id}/friendly`);
const stars = async (pool: pg.Pool, name: string, amount: number) => pool.query("UPDATE players SET stars = $2 WHERE nickname = $1", [name, amount]);

test("a member pays a star for their club to meet another at once; only their side is paid", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  const ada = await member(game, pool, "Ada");
  const other = (await found(ada, "Club of Ada")).json<Club>().id;
  await stars(pool, "Zoé", 3);
  const answer = await ask(zoe, other);
  expect(answer.statusCode).toBe(200);
  const match = await latest(zoe);
  expect(match).toMatchObject({ id: answer.json<{ match: number }>().match, kickOff: game.clock.now.toISOString(), league: null, you: { side: "home" }, home: { club: { name: "Les Bidons" } }, away: { club: { name: "Club of Ada" } } });
  expect(match.away.players.map(({ name }) => name)).toContain("Ada");
  expect((await pool.query("SELECT nickname FROM match_players JOIN players USING (account_id) WHERE match_id = $1", [match.id])).rows).toEqual([{ nickname: "Zoé" }]);
  expect((await pool.query("SELECT stars FROM players WHERE nickname = 'Zoé'")).rows).toEqual([{ stars: 2 }]);

  expect(code(await ask(zoe, other))).toEqual([409, "match_running"]);
  game.wait(0.1);
  expect(code(await ask(zoe, other))).toEqual([409, "friendly_done"]);
  // The other club still has its own.
  await stars(pool, "Ada", 1);
  expect((await ask(ada, id)).statusCode).toBe(200);
  game.wait(1);
  expect((await ask(zoe, other)).statusCode).toBe(200);
  expect(await friendlies(pool)).toHaveLength(3);
}));

test("no friendly without a star, against one's own club or against nobody, and nothing is paid", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  const other = (await clubOf(await guest(game, "Ada"))).id;
  await stars(pool, "Zoé", 0);
  expect(code(await ask(zoe, other))).toEqual([409, "no_stars"]);
  await stars(pool, "Zoé", 1);
  expect(code(await ask(zoe, id))).toEqual([409, "not_allowed"]);
  expect(code(await ask(zoe, 999_999))).toEqual([404, "not_found"]);
  expect((await pool.query("SELECT stars FROM players WHERE nickname = 'Zoé'")).rows).toEqual([{ stars: 1 }]);
  // Refusals leave the friendly of the day.
  expect((await ask(zoe, other)).statusCode).toBe(200);
}));

test("two members ask at once: one match, one star", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  const bob = await member(game, pool, "Bob");
  await join(bob, id);
  const other = (await clubOf(await guest(game, "Ada"))).id;
  await pool.query("UPDATE players SET stars = 1");
  const answers = await Promise.all([ask(zoe, other), ask(bob, other)]);
  expect(answers.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 409]);
  expect(await friendlies(pool)).toHaveLength(1);
}));

test("in a club run by the game too, nobody is worth less than half the best member", () => withSchema(async (pool) => {
  const { game } = await ready(pool);
  const ada = await guest(game, "Ada");
  const { club } = await me(ada);
  await pool.query("UPDATE players SET shooting = 200, heading = 200, dribbling = 200, sprint = 200, stamina = 200 WHERE nickname = 'Ada'");
  const client = await pool.connect();
  await arrangePlaces(client);
  const { teams } = await readSides(client, [club.id], game.clock.now);
  client.release();
  const strengths = teams.get(club.id)!.players.map((player) => player!.strength);
  expect(Math.max(...strengths)).toBe(1000);
  expect(Math.min(...strengths)).toBeGreaterThanOrEqual(500);
}));

test("players run by the game are as strong in a match as they are shown, however strong the club they meet", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  await transaction(pool, arrangePlaces);
  await startDay(pool, game.clock.now);
  await pool.query("UPDATE players SET shooting = 100000, stamina = 100000, talent_points = 7000000, stars = 1");
  const { rows: [other] } = await pool.query<{ club_id: number }>("SELECT club_id FROM fictional_players LIMIT 1");
  const shown = (await zoe.send("GET", `/api/clubs/${other!.club_id}`)).json<Club>().substitutes.map(({ talent }) => talent);
  expect(Math.max(...shown)).toBeLessThan(100);

  expect((await ask(zoe, other!.club_id)).statusCode).toBe(200);
  await transaction(pool, (client) => playNow(client, id, game.clock.now));
  const [asked, tried] = await friendlies(pool);
  expect(asked!.away.players.map(({ strength }) => Math.floor(strength))).toEqual(shown);
  for (const { strength } of tried!.away.players) expect(strength).toBeLessThan(100);
}));
