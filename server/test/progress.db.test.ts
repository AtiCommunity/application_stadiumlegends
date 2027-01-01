import type pg from "pg";
import { expect, test } from "vitest";
import type { Progress } from "../src/api.ts";
import { readdirSync, readFileSync } from "node:fs";
import { withSchema } from "./helpers/db.ts";
import { LOOK, player, startGame } from "./helpers/game.ts";

const MINUTE = 1 / 1440;
type Game = Awaited<ReturnType<typeof startGame>>;
type Browser = ReturnType<Game["browser"]>;

async function guest(pool: pg.Pool) {
  const game = await startGame(pool);
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  // The reward of the welcome match has its own tests.
  await pool.query("DELETE FROM matches");
  return { game, zoe };
}

const read = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>();
const collect = async (browser: Browser) => (await browser.send("POST", "/api/progress/collect")).json<Progress>();
const train = (browser: Browser, skill: string) => browser.send("POST", "/api/training", { skill });
const work = (browser: Browser, job: string) => browser.send("POST", "/api/jobs", { job });

async function checkLedger(pool: pg.Pool) {
  const { rows } = await pool.query(`SELECT coins, stars,
    (SELECT coalesce(sum(amount), 0) FROM ledger l WHERE l.account_id = p.account_id AND currency = 'coins') AS ledger_coins,
    (SELECT coalesce(sum(amount), 0) FROM ledger l WHERE l.account_id = p.account_id AND currency = 'stars') AS ledger_stars
    FROM players p`);
  for (const row of rows) expect([row.ledger_coins, row.ledger_stars]).toEqual([row.coins, row.stars]);
}

test("a new player starts with 10 everywhere, 100 coins and a whole day of energy", () => withSchema(async (pool) => {
  const { zoe } = await guest(pool);
  const progress = await read(zoe);
  expect(progress).toMatchObject({
    now: "2027-01-04T12:00:00.000Z", nextDayAt: "2027-01-05T03:00:00.000Z",
    coins: 100, stars: 0, energy: 100, talent: 50, activity: null, reward: null,
    skills: { shooting: 10, passing: 10, tackling: 10, reflexes: 10, stamina: 10 },
    prices: { shooting: 30, passing: 30, tackling: 30, reflexes: 30, stamina: 30 },
    popularity: { level: 1, points: 0, next: 20 },
  });
  expect(progress.jobs).toHaveLength(3);
  await checkLedger(pool);
}));

test("a job takes the energy at once and pays once, after its time", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const offer = (await read(zoe)).jobs[1]!;
  const started = (await work(zoe, offer.job)).json<Progress>();
  expect(started).toMatchObject({ energy: 90, coins: 100, activity: { kind: "job", job: offer.job, coins: offer.coins, endsAt: "2027-01-04T12:05:00.000Z" } });
  game.wait(4.9 * MINUTE);
  expect(await collect(zoe)).toMatchObject({ coins: 100, reward: null, activity: { kind: "job" } });
  game.wait(0.1 * MINUTE);
  expect(await collect(zoe)).toMatchObject({ coins: 100 + offer.coins, activity: null, reward: { kind: "job", job: offer.job, coins: offer.coins } });
  expect(await collect(zoe)).toMatchObject({ coins: 100 + offer.coins, reward: null });
  await checkLedger(pool);
}));

test("training takes coins and energy, then gives exactly one point", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  expect((await train(zoe, "shooting")).json()).toMatchObject({ coins: 70, energy: 90, talent: 50, skills: { shooting: 10 } });
  game.wait(5 * MINUTE);
  const after = await collect(zoe);
  expect(after).toMatchObject({ skills: { shooting: 11, passing: 10 }, talent: 52, reward: { kind: "training", skill: "shooting", points: 1 }, prices: { shooting: 32 } });
  await checkLedger(pool);
}));

test("reading changes nothing, even when the activity is over", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(zoe, "passing");
  game.wait(1);
  expect(await read(zoe)).toMatchObject({ activity: { kind: "training", skill: "passing" }, skills: { passing: 10 }, energy: 100 });
}));

test("simultaneous starts: one activity, one payment", () => withSchema(async (pool) => {
  const { zoe } = await guest(pool);
  const answers = await Promise.all(["shooting", "passing", "stamina"].map((skill) => train(zoe, skill)));
  expect(answers.map((answer) => answer.statusCode).toSorted()).toEqual([200, 409, 409]);
  expect(answers.filter((answer) => answer.statusCode === 409).map((answer) => answer.json())).toEqual([{ error: "busy" }, { error: "busy" }]);
  expect(await read(zoe)).toMatchObject({ coins: 70, energy: 90 });
}));

test("simultaneous collects pay once", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const offer = (await read(zoe)).jobs[0]!;
  await work(zoe, offer.job);
  game.wait(1);
  const answers = await Promise.all([collect(zoe), collect(zoe), collect(zoe)]);
  expect(answers.filter((answer) => answer.reward !== null)).toHaveLength(1);
  expect((await read(zoe)).coins).toBe(100 + offer.coins);
  await checkLedger(pool);
}));

test("starting something new collects what is finished", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(zoe, "shooting");
  game.wait(5 * MINUTE);
  expect((await train(zoe, "shooting")).json()).toMatchObject({
    coins: 38, energy: 80, skills: { shooting: 11 }, reward: { kind: "training", skill: "shooting", points: 1 }, activity: { kind: "training", skill: "shooting" },
  });
}));

test("an activity that crosses 04:00 keeps its reward, and the new day's energy is whole", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  game.clock.now = new Date("2027-01-05T02:58:00Z");
  await train(zoe, "shooting");
  expect((await read(zoe)).energy).toBe(90);
  game.clock.now = new Date("2027-01-05T03:03:00Z");
  expect(await collect(zoe)).toMatchObject({ energy: 100, skills: { shooting: 11 }, nextDayAt: "2027-01-06T03:00:00.000Z" });
}));

test("offers stay the same until a job starts", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const { jobs } = await read(zoe);
  game.wait(2);
  expect((await read(zoe)).jobs).toEqual(jobs);
  expect((await work(zoe, jobs[0]!.job)).json<Progress>().jobs).not.toEqual(jobs);
}));

test("what cannot be started says why and costs nothing", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const refused = async (answer: ReturnType<typeof train>, error: string) => {
    const { statusCode, json } = await answer;
    expect([statusCode, json()]).toEqual([409, { error }]);
  };
  await refused(work(zoe, "no-such-job"), "offer_gone");
  await pool.query("UPDATE players SET energy = 5, energy_day = '2027-01-04'");
  await refused(train(zoe, "shooting"), "no_energy");
  await refused(work(zoe, (await read(zoe)).jobs[1]!.job), "no_energy");
  game.wait(1);
  for (let spent = 0; spent < 3; spent++) {
    await train(zoe, "stamina");
    game.wait(5 * MINUTE);
  }
  await refused(train(zoe, "stamina"), "no_coins");
  expect((await train(zoe, "juggling")).statusCode).toBe(400);
  expect(await collect(zoe)).toMatchObject({ coins: 4, energy: 70, skills: { stamina: 13 }, activity: null });
  await checkLedger(pool);
}));

test("below the median talent of 20 active players, training costs 30% less", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  for (let n = 0; n < 20; n++) {
    await game.browser(`203.0.113.${n + 2}`).send("POST", "/api/player", player(`Rival ${n}`));
  }
  expect((await read(zoe)).prices.shooting).toBe(30);
  await pool.query("UPDATE players SET talent_points = 2000 WHERE nickname <> 'Zoé'");
  game.wait(1 / 23);
  expect((await read(zoe)).prices.shooting).toBe(21);
  expect((await train(zoe, "shooting")).json<Progress>().coins).toBe(79);
  // A week later the others are not active any more.
  game.wait(8);
  expect((await read(zoe)).prices.passing).toBe(30);
}));

test("changing position recomputes the talent", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(zoe, "shooting");
  game.wait(1);
  expect((await collect(zoe)).talent).toBe(52);
  await zoe.send("PATCH", "/api/player", { position: "goalkeeper" });
  expect((await read(zoe)).talent).toBe(50);
  await zoe.send("PATCH", "/api/player", { look: LOOK });
  expect((await read(zoe)).talent).toBe(50);
}));

test("progress needs a session", () => withSchema(async (pool) => {
  const visitor = (await startGame(pool)).browser();
  for (const answer of [await visitor.send("GET", "/api/progress"), await train(visitor, "shooting")]) {
    expect([answer.statusCode, answer.json()]).toEqual([401, { error: "no_session" }]);
  }
}));

test("a player created before this version gets the starting values", () => withSchema(async (pool) => {
  const folder = new URL("../src/db/migrations/", import.meta.url);
  const [before, [progress]] = [["001", "002", "003"], ["004"]]
    .map((numbers) => readdirSync(folder).filter((file) => numbers.includes(file.slice(0, 3))).toSorted()) as [string[], [string]];
  for (const file of before) await pool.query(readFileSync(new URL(file, folder), "utf8"));
  await pool.query("INSERT INTO accounts (created_at, last_seen_at) VALUES (now(), now())");
  await pool.query("INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at) VALUES (1, 'Zoé', 'zoe', 'forward', $1, now())", [LOOK]);
  await pool.query(readFileSync(new URL(progress, folder), "utf8"));
  expect((await pool.query("SELECT shooting, stamina, talent_points, coins, stars, energy, popularity FROM players")).rows)
    .toEqual([{ shooting: 10, stamina: 10, talent_points: 1000, coins: 100, stars: 0, energy: 100, popularity: 0 }]);
  await checkLedger(pool);
}));
