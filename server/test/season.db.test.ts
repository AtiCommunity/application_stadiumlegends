import type pg from "pg";
import { expect, test } from "vitest";
import type { Club, ClubRanking, League, Progress } from "../src/api.ts";
import { transaction } from "../src/db/pool.ts";
import { pairs } from "../src/game/season.ts";
import { arrangePlaces } from "../src/leagues/places.ts";
import { countFinished, turnSeason } from "../src/leagues/seasons.ts";
import { deleteOldMatches } from "../src/matches/clean.ts";
import { playAll, playKickOff } from "../src/matches/kickoff.ts";
import { type Browser, crowd, found, give, leave, me, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame } from "./helpers/game.ts";

const MONDAY = "2027-01-04T12:00:00Z";
const AFTER = new Date("2027-02-01T03:00:00Z");
const minutesLater = (time: string | Date, minutes: number) => new Date(new Date(time).getTime() + minutes * 60_000);
const league = async (browser: Browser, level: number, division: number) => (await browser.send("GET", `/api/leagues/${level}/${division}`)).json<League>();
const collect = async (browser: Browser) => (await browser.send("POST", "/api/progress/collect")).json<Progress>();
const matches = async (pool: pg.Pool) => (await pool.query("SELECT kind, round, level, division, home_slot, away_slot FROM matches WHERE kind <> 'welcome' ORDER BY id")).rows;
const rounds = async (pool: pg.Pool) => (await pool.query("SELECT starts_on::text, rounds, ended_at IS NOT NULL AS ended FROM seasons ORDER BY id")).rows;
const totals = async (pool: pg.Pool) => (await pool.query(
  "SELECT sum(played)::int AS played, sum(won)::int AS won, sum(lost)::int AS lost, sum(scored)::int AS scored, sum(conceded)::int AS conceded FROM league_places")).rows[0];

/** The first season has started, and Zoé has a club in the lowest level. */
async function ready(pool: pg.Pool) {
  const game = await startGame(pool, { testMode: true });
  const zoe = await member(game, pool, "Zoé");
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  await turnSeason(pool, new Date(MONDAY));
  return { game, zoe, id };
}

test("a kick-off plays the next round of every league, and a missed one is not skipped", () => withSchema(async (pool) => {
  const { game, zoe } = await ready(pool);
  expect(await rounds(pool)).toEqual([{ starts_on: "2027-01-04", rounds: 0, ended: false }]);
  const { nextMatch } = await collect(zoe);
  expect(nextMatch).toMatchObject({ at: "2027-01-04T13:00:00.000Z", league: true, opponent: { side: 1 } });

  expect(await playKickOff(pool, new Date("2027-01-04T13:00:00Z"))).toBe(24);
  const first = await matches(pool);
  expect(first.every(({ kind, round }) => kind === "league" && round === 0)).toBe(true);
  for (const [level, division] of [[1, 1], [2, 1], [2, 2]]) {
    expect(first.filter((one) => one.level === level && one.division === division).map((one) => [one.home_slot, one.away_slot])).toEqual(pairs(0));
  }
  const { rows: [own] } = await pool.query("SELECT home_club, away_club FROM matches m JOIN match_players p ON p.match_id = m.id WHERE kind = 'league'");
  expect([own.home_club, own.away_club].map(({ game, name }) => game ?? name).toSorted()).toEqual([nextMatch.opponent!.game, "Les Bidons"].toSorted());
  game.clock.now = new Date("2027-01-04T13:01:00Z");
  expect((await collect(zoe)).league).toMatchObject({ level: 2 });
  expect((await zoe.send("GET", "/api/matches/latest")).json().league).toMatchObject({ level: 2, round: 1 });
  // The server was off for a whole day.
  expect(await playKickOff(pool, new Date("2027-01-05T17:00:00Z"))).toBe(24);
  expect((await matches(pool)).slice(24).every(({ round }) => round === 1)).toBe(true);
}));

test("a visitor sees the staff, the eleven and the results of a club, not its money nor its tactic", () => withSchema(async (pool) => {
  const { game, zoe, id } = await ready(pool);
  const max = await member(game, pool, "Max");
  const visit = async () => (await max.send("GET", `/api/clubs/${id}`)).json<Club>();
  const kickOff = "2027-01-04T13:00:00Z";
  await playKickOff(pool, new Date(kickOff));
  game.clock.now = minutesLater(kickOff, 1);
  // The match goes on: its score is nobody's business yet.
  expect((await visit()).season).toMatchObject({ played: 0, results: [] });
  game.clock.now = minutesLater(kickOff, 6);
  await countFinished(pool, game.clock.now);
  const seen = await visit();
  expect(seen).toMatchObject({ inside: null, levels: { stadium: 0, coach: 0, manager: 0 }, formation: "4-3-3" });
  expect(seen.eleven.filter((one) => one !== null)).toEqual([seen.people[0]!.id]);
  const [result] = seen.season!.results;
  const match = (await max.send("GET", `/api/matches/${result!.match}`)).json();
  const [own, other] = result!.home ? [match.home, match.away] : [match.away, match.home];
  expect(own.club.name).toBe("Les Bidons");
  expect(other.club).toEqual(result!.opponent);
  expect(result!.score).toEqual(result!.home ? match.score : match.score.toReversed());
  expect(seen.season).toMatchObject({ played: 1, scored: result!.score[0], conceded: result!.score[1] });
  // Its members have the chat instead.
  expect((await zoe.send("GET", `/api/clubs/${id}`)).json<Club>().season).toBeNull();
}));

test("after 105 rounds, the remaining kick-offs are friendlies", () => withSchema(async (pool) => {
  const { zoe } = await ready(pool);
  await pool.query("UPDATE seasons SET rounds = 104");
  expect(await playKickOff(pool, new Date("2027-01-04T13:00:00Z"))).toBe(24);
  expect((await collect(zoe)).nextMatch).toMatchObject({ league: false, opponent: null });
  expect(await playKickOff(pool, new Date("2027-01-04T17:00:00Z"))).toBe(1);
  expect((await matches(pool)).at(-1)).toMatchObject({ kind: "friendly", round: null });
  expect(await rounds(pool)).toMatchObject([{ rounds: 105 }]);
}));

test("a table does not move before the end of a match, then moves once, even with two servers", () => withSchema(async (pool) => {
  const { zoe } = await ready(pool);
  const kickOff = "2027-01-04T13:00:00Z";
  await playKickOff(pool, new Date(kickOff));
  expect(await countFinished(pool, minutesLater(kickOff, 4.9))).toBe(0);
  expect((await totals(pool)).played).toBe(0);
  expect((await Promise.all([1, 2, 3].map(() => countFinished(pool, minutesLater(kickOff, 5))))).toSorted((a, b) => a - b)).toEqual([0, 0, 24]);
  const { played, won, lost, scored, conceded } = await totals(pool);
  expect([played, won, scored]).toEqual([48, lost, conceded]);
  const table = await league(zoe, 2, 1);
  expect(table).toMatchObject({ level: 2, division: 1, levels: 2, round: 1, rounds: 105, endsAt: "2027-02-01T03:00:00.000Z" });
  expect(table.places.map(({ rank }) => rank)).toEqual(Array.from({ length: 16 }, (_, index) => index + 1));
  expect(table.places.map(({ zone }) => zone)).toEqual(["up", "up", ...Array(14).fill(null)]);
  expect((await league(zoe, 1, 1)).places.slice(-5).map(({ zone }) => zone)).toEqual([null, "down", "down", "down", "down"]);
  for (const { club, rank, points, won: victories, drawn } of table.places) {
    expect([club!.league!.rank, points]).toEqual([rank, victories * 3 + drawn]);
  }
  for (const nowhere of ["3/1", "2/3", "0/1", "x/1"]) expect([400, 404]).toContain((await zoe.send("GET", `/api/leagues/${nowhere}`)).statusCode);
}));

test("a match started before a club closed counts for its place, and is kept until it has", () => withSchema(async (pool) => {
  const { zoe, id } = await ready(pool);
  const { rows: [place] } = await pool.query("SELECT level, division, slot FROM league_places WHERE club_id = $1", [id]);
  await playKickOff(pool, new Date("2027-01-04T13:00:00Z"));
  await leave(zoe);
  await transaction(pool, arrangePlaces);
  await pool.query("UPDATE match_players SET settled_at = now()");
  await deleteOldMatches(pool, new Date("2027-01-25T12:00:00Z"));
  await countFinished(pool, new Date("2027-01-25T12:00:00Z"));
  const { rows } = await pool.query(
    "SELECT played, game IS NOT NULL AS game_run FROM league_places JOIN clubs c ON c.id = club_id WHERE (level, division, slot) = ($1, $2, $3)", [place.level, place.division, place.slot]);
  expect(rows).toEqual([{ played: 1, game_run: true }]);
  expect(await deleteOldMatches(pool, new Date("2027-01-25T12:00:00Z"))).toBeGreaterThan(20);
}));

test("a club without an active member plays with substitutes, and nobody is paid for it", () => withSchema(async (pool) => {
  const { id } = await ready(pool);
  await crowd(pool, id, 3);
  await pool.query("UPDATE accounts SET last_seen_at = '2026-12-20'");
  await playKickOff(pool, new Date("2027-01-04T13:00:00Z"));
  const { rows } = await pool.query("SELECT CASE WHEN home_club->>'name' = 'Les Bidons' THEN home ELSE away END AS own FROM matches WHERE 'Les Bidons' IN (home_club->>'name', away_club->>'name') AND kind = 'league'");
  expect(rows).toHaveLength(1);
  expect(rows[0].own.players.map(({ strength }: { strength: number }) => strength)).toEqual(Array(11).fill(50));
  expect((await pool.query("SELECT 1 FROM match_players JOIN matches m ON m.id = match_id WHERE kind = 'league'")).rowCount).toBe(0);
}));

test("at the end of a season, the final tables are kept, clubs go up and down, and the points go back to zero", () => withSchema(async (pool) => {
  const { zoe, id } = await ready(pool);
  await give(pool, "Zoé", 500);
  await pool.query("UPDATE clubs SET stadium = 3, coins = 70 WHERE id = $1", [id]);
  const before = await me(zoe);
  const { coins, skills } = await collect(zoe);
  // The places lead in the order of their slots, except that Zoé's club wins its league.
  await pool.query("UPDATE league_places SET played = 20, won = CASE WHEN club_id = $1 THEN 20 ELSE 16 - slot END, scored = 30, conceded = 20", [id]);
  const clubsOf = async (level: number, division: number) =>
    (await pool.query<{ club_id: number }>("SELECT club_id FROM league_places WHERE level = $1 AND division = $2 ORDER BY points DESC, slot", [level, division])).rows.map((row) => row.club_id);
  const [top, left, right] = [await clubsOf(1, 1), await clubsOf(2, 1), await clubsOf(2, 2)];
  expect([left[0], right[0]]).toContain(id);

  expect(await turnSeason(pool, new Date(AFTER.getTime() - 1))).toBe(false);
  // The server was off at that moment; two of them come back.
  const back = new Date("2027-02-03T09:30:00Z");
  expect((await Promise.all([turnSeason(pool, back), turnSeason(pool, back)])).toSorted()).toEqual([false, true]);
  expect(await rounds(pool)).toEqual([{ starts_on: "2027-01-04", rounds: 0, ended: true }, { starts_on: "2027-02-01", rounds: 0, ended: false }]);

  const now = async (level: number, division: number) => (await clubsOf(level, division)).toSorted((a, b) => a - b);
  const sorted = (ids: number[]) => ids.toSorted((a, b) => a - b);
  expect(await now(1, 1)).toEqual(sorted([...top.slice(0, 12), ...left.slice(0, 2), ...right.slice(0, 2)]));
  expect(await now(2, 1)).toEqual(sorted([...left.slice(2), ...top.slice(12, 14)]));
  expect(await now(2, 2)).toEqual(sorted([...right.slice(2), ...top.slice(14)]));
  expect(await totals(pool)).toMatchObject({ played: 0, won: 0, scored: 0 });
  const { rows } = await pool.query("SELECT club_id, club, rank, won FROM season_results WHERE level = 2 AND division = $1 ORDER BY rank", [before.club.league!.division]);
  expect(rows).toHaveLength(16);
  expect(rows[0]).toMatchObject({ club_id: id, club: { name: "Les Bidons" }, rank: 1, won: 20 });

  const after = await me(zoe);
  expect(after.club).toMatchObject({ id, league: { level: 1, division: 1 } });
  expect(await collect(zoe)).toMatchObject({ coins, skills });
  expect((await pool.query("SELECT stadium, coins FROM clubs WHERE id = $1", [id])).rows).toEqual([{ stadium: 3, coins: 70 }]);
}));

test("fictional players keep their names from one match to the next, and are stronger in the upper league", () => withSchema(async (pool) => {
  await ready(pool);
  await playKickOff(pool, new Date("2027-01-04T13:00:00Z"));
  await playKickOff(pool, new Date("2027-01-04T17:00:00Z"));
  const { rows } = await pool.query(
    `SELECT level, club->>'game' AS game, array_agg(DISTINCT names) AS names, avg(strength)::float AS strength FROM (
       SELECT level, home_club AS club, jsonb_path_query_array(home, '$.players[*].name') AS names, (SELECT avg((p->>'strength')::float) FROM jsonb_array_elements(home->'players') p) AS strength FROM matches WHERE kind = 'league'
       UNION ALL SELECT level, away_club, jsonb_path_query_array(away, '$.players[*].name'), (SELECT avg((p->>'strength')::float) FROM jsonb_array_elements(away->'players') p) FROM matches WHERE kind = 'league') sides
     WHERE club->>'game' IS NOT NULL GROUP BY level, club->>'game'`);
  expect(rows).toHaveLength(47);
  for (const { names } of rows) expect(names).toHaveLength(1);
  const strengths = (level: number) => rows.filter((row) => row.level === level).map(({ strength }) => strength);
  expect(Math.min(...strengths(1))).toBeGreaterThan(Math.max(...strengths(2)) * 0.95);
}));

test("the ranking of the clubs goes by level, then points, and opens on the reader's page", () => withSchema(async (pool) => {
  const { zoe, id } = await ready(pool);
  await pool.query("UPDATE league_places SET played = 1, lost = 1 WHERE club_id = $1", [id]);
  await pool.query("UPDATE league_places SET conceded = 5 WHERE club_id = $1", [id]);
  const ranking = async (query = "") => (await zoe.send("GET", `/api/rankings/clubs${query}`)).json<ClubRanking>();
  const { from, total, yours, clubs } = await ranking();
  expect([from, total, yours, clubs.length]).toEqual([1, 48, 48, 48]);
  expect(clubs.map(({ rank }) => rank)).toEqual(Array.from({ length: 48 }, (_, index) => index + 1));
  expect(clubs.map(({ league: of }) => of!.level)).toEqual([...Array(16).fill(1), ...Array(32).fill(2)]);
  expect(clubs.at(-1)).toMatchObject({ id, name: "Les Bidons", points: 0 });
  expect((await ranking("?from=40")).clubs.map(({ rank }) => rank)).toEqual([40, 41, 42, 43, 44, 45, 46, 47, 48]);
  expect((await zoe.send("GET", "/api/rankings/clubs?from=abc")).statusCode).toBe(400);
}));

test("the shortcuts of the test mode play a round in a minute and a half, and end the season", () => withSchema(async (pool) => {
  const { zoe } = await ready(pool);
  expect((await zoe.send("POST", "/api/test", { action: "round" })).statusCode).toBe(204);
  expect((await collect(zoe)).match).toMatchObject({ endsAt: "2027-01-04T12:01:30.000Z", settled: false });
  expect((await zoe.send("POST", "/api/test", { action: "season" })).statusCode).toBe(204);
  expect(await rounds(pool)).toEqual([{ starts_on: "2027-01-04", rounds: 1, ended: true }, { starts_on: "2027-01-04", rounds: 0, ended: false }]);
  // The match that was going on counted for the former season.
  expect(await countFinished(pool, new Date("2027-01-05T12:00:00Z"))).toBe(0);
  expect(await totals(pool)).toMatchObject({ played: 0 });
}));

test("a whole season adds up, and the strongest clubs finish on top", () => withSchema(async (pool) => {
  const { id } = await ready(pool);
  await crowd(pool, id, 10);
  await pool.query("UPDATE players SET shooting = 40, heading = 40, dribbling = 40, sprint = 40, stamina = 40");
  for (let round = 0; round < 105; round++) await transaction(pool, (client) => playAll(client, new Date(MONDAY), new Date(MONDAY)));
  expect(await countFinished(pool, AFTER)).toBe(105 * 24);
  const { rows } = await pool.query(
    `SELECT level, division, club_id, played, points, won, drawn, lost, scored, conceded, (SELECT avg(form)::float FROM fictional_players f WHERE f.club_id = p.club_id) AS form
     FROM league_places p ORDER BY level, division, points DESC`);
  const correlations: number[] = [];
  for (const table of Map.groupBy(rows, (row) => `${row.level}.${row.division}`).values()) {
    expect(table.every(({ played }) => played === 105)).toBe(true);
    const sum = (key: string) => table.reduce((total, row) => total + row[key], 0);
    expect([sum("won"), sum("scored")]).toEqual([sum("lost"), sum("conceded")]);
    expect(sum("points")).toBe(sum("won") * 3 + sum("drawn"));
    const fictional = table.filter(({ club_id: club }) => club !== id);
    const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
    const [form, points] = [mean(fictional.map((row) => row.form)), mean(fictional.map((row) => row.points))];
    const spread = (key: "form" | "points", middle: number) => Math.sqrt(fictional.reduce((total, row) => total + (row[key] - middle) ** 2, 0));
    correlations.push(fictional.reduce((total, row) => total + (row.form - form) * (row.points - points), 0) / spread("form", form) / spread("points", points));
  }
  console.info("form against points:", correlations.map((value) => value.toFixed(2)).join(" "), "; first and last:", rows.slice(0, 16).map(({ points }) => points).join(" "));
  for (const correlation of correlations) expect(correlation).toBeGreaterThan(0.5);
  // Eleven players of the usual level dominate the lowest league.
  expect(rows.filter(({ level, division }) => level === 2 && division === rows.find(({ club_id: club }) => club === id).division)[0].club_id).toBe(id);
}), 120_000);

test("500 clubs of players play a round in under 20 seconds", () => withSchema(async (pool) => {
  await ready(pool);
  await pool.query("INSERT INTO clubs (name, name_key, crest) SELECT 'Club ' || n, 'club' || n, '{\"shape\":0,\"colours\":0,\"symbol\":\"goat\"}' FROM generate_series(1, 499) n");
  await pool.query("INSERT INTO accounts (created_at, last_seen_at) SELECT '2027-01-04', '2027-01-04' FROM generate_series(1, 4990)");
  await pool.query(
    `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
     SELECT id, 'Fan ' || id, 'fan' || id, (ARRAY['goalkeeper', 'defender', 'midfielder', 'forward'])[1 + id % 4], '{}', created_at, 1000, 0, 100, '2027-01-04', 10 + id % 50, 10, 10, 10, 10
     FROM accounts WHERE id > 1`);
  await pool.query(
    `INSERT INTO club_members (account_id, club_id, hired, joined_at)
     SELECT account_id, (SELECT min(id) FROM clubs WHERE name = 'Club 1') + account_id % 499, false, created_at FROM players WHERE account_id > 1`);
  await transaction(pool, arrangePlaces);
  const start = performance.now();
  const played = await playKickOff(pool, new Date("2027-01-04T13:00:00Z"));
  const spent = performance.now() - start;
  console.info(`${played} matches in ${Math.round(spent)} ms`);
  expect(played).toBeGreaterThan(300);
  expect(spent).toBeLessThan(20_000);
}), 90_000);
