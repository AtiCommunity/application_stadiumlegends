import type pg from "pg";
import { expect, test } from "vitest";
import type { Progress, Shop } from "../src/api.ts";
import { gameDay } from "../src/game/day.ts";
import { SETTINGS } from "../src/game/settings.ts";
import { SKILLS_OF, STARTING_SKILLS, type Skill } from "../src/game/skills.ts";
import { nextInCombo, trainingEnergy, trainingThousandths } from "../src/game/training.ts";
import { readdirSync, readFileSync } from "node:fs";
import { withSchema } from "./helpers/db.ts";
import { LOOK, player, startGame, train } from "./helpers/game.ts";

const MINUTE = 1 / 1440;
const HOUR = 1 / 24;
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
const settle = async (browser: Browser) => (await browser.send("POST", "/api/progress/settle")).json<Progress>();
const ask = (browser: Browser, skill: string) => browser.send("POST", "/api/training", { skill });
const work = (browser: Browser, job: string, hours = 1) => browser.send("POST", "/api/jobs", { job, hours });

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
    skills: STARTING_SKILLS,
    popularity: { level: 1, points: 0, next: 20 },
  });
  expect(progress.jobs).toHaveLength(1);
  expect(progress.trainings.map(({ level }) => level)).toEqual([10, 10, 10]);
  for (const { skill, minutes, points } of progress.trainings) expect(points).toBe(Math.floor(trainingThousandths(10, trainingEnergy(skill, minutes)) / 1000));
  await checkLedger(pool);
}));

test("a job lasts the hours chosen, takes no energy, and brings coins and fame once, after its time", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const offer = (await read(zoe)).jobs[0]!;
  const started = (await work(zoe, offer.job, 3)).json<Progress>();
  const coins = 3 * offer.coinsPerHour;
  expect(started).toMatchObject({ energy: 100, coins: 100, activity: { kind: "job", job: offer.job, coins, endsAt: "2027-01-04T15:00:00.000Z" } });
  game.wait(2.9 * HOUR);
  expect(await collect(zoe)).toMatchObject({ coins: 100, reward: null, activity: { kind: "job" } });
  game.wait(0.1 * HOUR);
  expect(await collect(zoe)).toMatchObject({ coins: 100 + coins, activity: null, reward: { kind: "job", job: offer.job, coins, popularity: 3 }, popularity: { points: 3 } });
  expect(await collect(zoe)).toMatchObject({ coins: 100 + coins, reward: null });
  await checkLedger(pool);
}));

test("something to wear found at work goes to the locker", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const jobs: { clothesPerHour: number } = SETTINGS.jobs;
  const usual = jobs.clothesPerHour;
  jobs.clothesPerHour = 1;
  try {
    await work(zoe, (await read(zoe)).jobs[0]!.job);
    game.wait(0.05);
    const { reward } = await collect(zoe);
    const item = reward?.kind === "job" ? reward.item : null;
    expect(item).toBeTypeOf("string");
    expect((await zoe.send("GET", "/api/shop")).json<Shop>().owned).toEqual([{ item, worn: false }]);
  } finally {
    jobs.clothesPerHour = usual;
  }
}));

test("a job lasts from 1 to 10 whole hours", () => withSchema(async (pool) => {
  const { zoe } = await guest(pool);
  const { job } = (await read(zoe)).jobs[0]!;
  for (const hours of [0, 11, 1.5, -1]) expect((await work(zoe, job, hours)).statusCode, String(hours)).toBe(400);
  expect((await zoe.send("POST", "/api/jobs", { job })).statusCode).toBe(400);
  expect((await work(zoe, job, 10)).json<Progress>().activity?.endsAt).toBe("2027-01-04T22:00:00.000Z");
}));

test("training takes energy, then gives its points and a few coins, once", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  expect((await train(pool, zoe, "shooting")).json()).toMatchObject({ coins: 100, energy: 90, talent: 50, skills: { shooting: 10 }, activity: { endsAt: "2027-01-04T12:10:00.000Z" } });
  game.wait(9 * MINUTE);
  expect((await collect(zoe)).reward).toBeNull();
  game.wait(MINUTE);
  const after = await collect(zoe);
  expect(after).toMatchObject({ coins: 140, skills: { shooting: 15, heading: 10 }, talent: 62, reward: { kind: "training", skill: "shooting", points: 5, coins: 40 } });
  expect(await collect(zoe)).toMatchObject({ coins: 140, skills: { shooting: 15 }, reward: null });
  await checkLedger(pool);
}));

test("the third training of a day brings a star, and only that one", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const finish = async () => {
    await pool.query("UPDATE players SET energy = 100");
    await train(pool, zoe, "shooting");
    game.wait(10 * MINUTE);
    const { reward, stars, trainingsToday } = await collect(zoe);
    return [reward?.kind === "training" && reward.stars, stars, trainingsToday];
  };
  expect([await finish(), await finish(), await finish(), await finish()]).toEqual([[0, 0, 1], [0, 0, 2], [1, 1, 3], [0, 1, 4]]);
  await checkLedger(pool);
  game.wait(1);
  expect((await read(zoe)).trainingsToday).toBe(0);
  expect([await finish(), await finish(), await finish()]).toEqual([[0, 1, 1], [0, 1, 2], [1, 2, 3]]);
}));

test("now and then an offer brings a star, which cancelling neither draws nor loses", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const starred = async () => (await read(zoe)).trainings.find(({ stars }) => stars > 0);
  const begin = async (skill: Skill) => {
    await pool.query("UPDATE players SET energy = 100");
    expect((await zoe.send("POST", "/api/training", { skill })).statusCode).toBe(200);
  };
  await pool.query("UPDATE players SET trainings_today = 10, energy_day = $1", [gameDay(game.clock.now)]);
  const without = [];
  while (!await starred()) {
    without.push(1);
    // However many are started then cancelled, no star comes.
    if (without.length === 1) {
      for (let time = 0; time < 30; time++) {
        await begin((await read(zoe)).trainings[0]!.skill);
        await zoe.send("POST", "/api/progress/cancel");
        expect(await starred()).toBeUndefined();
      }
    }
    await pool.query("UPDATE players SET trainings_today = trainings_today + 1");
  }
  await begin((await starred())!.skill);
  await zoe.send("POST", "/api/progress/cancel");
  expect((await read(zoe)).stars).toBe(0);

  await begin((await starred())!.skill);
  game.wait(20 * MINUTE);
  const { reward, stars } = await collect(zoe);
  expect([reward?.kind === "training" && reward.stars, stars]).toEqual([1, 1]);
  await checkLedger(pool);
}));

test("trainings in the right order make a combo, which a wrong one or a job ends", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  expect((await read(zoe)).combo).toEqual({ count: 0, nextPercent: 0 });
  const points = [];
  let last: Skill | null = null;
  for (let time = 0; time < 5; time++) {
    // A forward, as every player of these tests.
    const skill: Skill = nextInCombo("forward", last) ?? "shooting";
    // Always offered, without drawing again.
    if (last) expect((await read(zoe)).trainings.map((offer) => offer.skill)).toContain(skill);
    await train(pool, zoe, skill);
    last = skill;
    game.wait(10 * MINUTE);
    const { reward } = await collect(zoe);
    points.push(reward?.kind === "training" && reward.points);
  }
  // Stamina takes twice the energy, and gives more than twice the points. The fifth is the first skill again, from 15 on.
  expect(points).toEqual([5, 10, 5, 6, 5]);
  // What is over a whole point is kept, unseen.
  expect((await read(zoe)).skills).toMatchObject({ shooting: 20, stamina: 20, sprint: 15, heading: 16 });
  expect((await pool.query("SELECT skill_parts FROM players")).rows).toEqual([{ skill_parts: { shooting: 200, stamina: 920, sprint: 800, heading: 200 } }]);
  const { combo, jobs } = await read(zoe);
  expect(combo).toEqual({ count: 5, nextPercent: 50 });
  expect((await work(zoe, "no-such-job")).statusCode).toBe(409);
  expect((await read(zoe)).combo).toEqual(combo);
  expect((await work(zoe, jobs[0]!.job)).json<Progress>().combo).toEqual({ count: 0, nextPercent: 0 });
  game.wait(1);
  await collect(zoe);
  expect((await train(pool, zoe, "shooting")).json<Progress>().combo).toEqual({ count: 1, nextPercent: 10 });
  game.wait(10 * MINUTE);
  await collect(zoe);
  expect((await train(pool, zoe, "shooting")).json<Progress>().combo).toEqual({ count: 1, nextPercent: 10 });
  game.wait(10 * MINUTE);
  await collect(zoe);
  expect((await train(pool, zoe, "dribbling")).json<Progress>().combo).toEqual({ count: 0, nextPercent: 0 });
}));

test("reading changes nothing, even when the activity is over", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(pool, zoe, "heading");
  game.wait(1);
  expect(await read(zoe)).toMatchObject({ activity: { kind: "training", skill: "heading" }, skills: { heading: 10 }, energy: 100 });
  // Nothing was written: the same answer again.
  expect((await pool.query("SELECT energy FROM players")).rows).toEqual([{ energy: 90 }]);
}));

test("simultaneous starts: one activity, one payment", () => withSchema(async (pool) => {
  const { zoe } = await guest(pool);
  const { trainings } = await read(zoe);
  const answers = await Promise.all(trainings.map(({ skill }) => ask(zoe, skill)));
  expect(answers.map((answer) => answer.statusCode).toSorted()).toEqual([200, 409, 409]);
  expect(answers.filter((answer) => answer.statusCode === 409).map((answer) => answer.json())).toEqual([{ error: "busy" }, { error: "busy" }]);
  const started = trainings[answers.findIndex((answer) => answer.statusCode === 200)]!;
  expect(await read(zoe)).toMatchObject({ coins: 100, energy: 100 - started.energy, activity: { skill: started.skill } });
}));

test("simultaneous collects pay once", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const offer = (await read(zoe)).jobs[0]!;
  await work(zoe, offer.job);
  game.wait(1);
  const answers = await Promise.all([collect(zoe), collect(zoe), collect(zoe)]);
  expect(answers.filter((answer) => answer.reward !== null)).toHaveLength(1);
  expect((await read(zoe)).coins).toBe(100 + offer.coinsPerHour);
  await checkLedger(pool);
}));

test("nothing new starts before the gains are collected, and nothing else collects them", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(pool, zoe, "shooting");
  game.wait(10 * MINUTE);
  const gains = { kind: "training", skill: "shooting", points: 5, coins: 40, stars: 0 };
  const waiting = { coins: 100, energy: 90, skills: { shooting: 10 }, reward: null, activity: { kind: "training", skill: "shooting", gains } };
  expect(await settle(zoe)).toMatchObject(waiting);
  await pool.query("UPDATE players SET stars = 1");
  const { jobs, trainings } = await read(zoe);
  const starts = [await train(pool, zoe, "shooting"), await ask(zoe, trainings[0]!.skill), await work(zoe, jobs[0]!.job), await zoe.send("POST", "/api/physio")];
  for (const answer of starts) expect([answer.statusCode, answer.json()]).toEqual([409, { error: "uncollected" }]);
  await zoe.send("POST", "/api/progress/visit");
  // They never expire, and rest counts from the end.
  game.wait(40);
  expect(await settle(zoe)).toMatchObject({ ...waiting, energy: 100 });
  expect(await collect(zoe)).toMatchObject({ coins: 140, skills: { shooting: 15 }, reward: gains, activity: null });
  expect((await train(pool, zoe, "shooting")).statusCode).toBe(200);
}));

test("gains are fixed once the activity is over", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const jobs: { clothesPerHour: number } = SETTINGS.jobs;
  const usual = jobs.clothesPerHour;
  jobs.clothesPerHour = 1;
  try {
    await work(zoe, (await read(zoe)).jobs[0]!.job);
    game.wait(HOUR);
    const { gains } = (await settle(zoe)).activity!;
    expect(gains).toMatchObject({ kind: "job", item: expect.any(String) });
    jobs.clothesPerHour = 0;
    // A better player since then: the same gains.
    await pool.query("UPDATE players SET popularity = 100000");
    game.wait(3);
    expect((await settle(zoe)).activity!.gains).toEqual(gains);
    expect((await collect(zoe)).reward).toEqual(gains);
  } finally {
    jobs.clothesPerHour = usual;
  }
}));

test("the star is for the day when the training ended, not when it is collected", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  for (let time = 0; time < 3; time++) {
    await train(pool, zoe, "shooting");
    game.wait(10 * MINUTE);
    if (time < 2) await collect(zoe);
  }
  game.wait(1);
  const collected = await collect(zoe);
  expect(collected).toMatchObject({ stars: 1, trainingsToday: 0, reward: { stars: 1 } });
  await train(pool, zoe, "shooting");
  game.wait(10 * MINUTE);
  expect(await collect(zoe)).toMatchObject({ stars: 1, trainingsToday: 1, reward: { stars: 0 } });
}));

test("energy comes back with rest, not with the new day", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  game.clock.now = new Date("2027-01-05T02:58:00Z");
  await train(pool, zoe, "shooting");
  expect((await read(zoe)).energy).toBe(90);
  game.clock.now = new Date("2027-01-05T03:08:00Z");
  expect(await collect(zoe)).toMatchObject({ energy: 90, nextEnergyAt: "2027-01-05T03:22:24.000Z", skills: { shooting: 15 }, nextDayAt: "2027-01-06T03:00:00.000Z" });
  game.wait(HOUR);
  expect((await read(zoe)).energy).toBe(94);
  // Ten hours of work give nothing back.
  await work(zoe, (await read(zoe)).jobs[0]!.job, 10);
  expect(await read(zoe)).toMatchObject({ energy: 94, nextEnergyAt: null });
  game.wait(10 * HOUR);
  expect((await collect(zoe)).energy).toBe(94);
  game.wait(1);
  expect(await read(zoe)).toMatchObject({ energy: 100, nextEnergyAt: null });
}));

test("a cancelled job pays nothing, and a cancelled training gives no energy back", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const cancel = async () => (await zoe.send("POST", "/api/progress/cancel")).json<Progress>();
  await work(zoe, (await read(zoe)).jobs[0]!.job, 10);
  game.wait(9 * HOUR);
  expect(await cancel()).toMatchObject({ activity: null, reward: null, coins: 100 });
  await train(pool, zoe, "shooting");
  expect(await cancel()).toMatchObject({ activity: null, reward: null, coins: 100, energy: 90, skills: { shooting: 10 }, combo: { count: 0, nextPercent: 0 } });
  game.wait(1);
  expect(await collect(zoe)).toMatchObject({ reward: null, coins: 100, skills: { shooting: 10 } });
}));

test("cancelling what has just ended loses nothing, and breaks no combo", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(pool, zoe, "shooting");
  game.wait(10 * MINUTE);
  for (let time = 0; time < 2; time++) {
    const answer = (await zoe.send("POST", "/api/progress/cancel")).json<Progress>();
    expect(answer).toMatchObject({ reward: null, activity: { gains: { points: 5 } }, combo: { count: 1 } });
  }
  expect(await collect(zoe)).toMatchObject({ reward: { points: 5 }, skills: { shooting: 15 }, combo: { count: 1 } });
}));

test("offers stay the same until a job starts", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const { jobs } = await read(zoe);
  game.wait(2);
  expect((await read(zoe)).jobs).toEqual(jobs);
  expect((await work(zoe, jobs[0]!.job)).json<Progress>().jobs).not.toEqual(jobs);
}));

test("three trainings are offered until one starts, and no other can", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const { trainings, skills } = await read(zoe);
  expect(trainings).toHaveLength(3);
  const missing = SKILLS_OF.forward.find((skill) => !trainings.some((offer) => offer.skill === skill))!;
  const refusal = await ask(zoe, missing);
  expect([refusal.statusCode, refusal.json()]).toEqual([409, { error: "offer_gone" }]);
  game.wait(2);
  expect(await read(zoe)).toMatchObject({ trainings, skills, coins: 100, energy: 100 });
  // Two draws in a row can be alike: several trainings cannot all be.
  const draws = new Set([JSON.stringify(trainings.map(({ skill }) => skill))]);
  for (let time = 0; time < 8; time++) {
    const { trainings: [first] } = await read(zoe);
    draws.add(JSON.stringify((await ask(zoe, first!.skill)).json<Progress>().trainings.map(({ skill }) => skill)));
    game.wait(20 * MINUTE);
    await collect(zoe);
  }
  expect(draws.size).toBeGreaterThan(2);
}));

test("what cannot be started says why and costs nothing", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  const refused = async (answer: ReturnType<typeof ask>, error: string) => {
    const { statusCode, json } = await answer;
    expect([statusCode, json()]).toEqual([409, { error }]);
  };
  await refused(work(zoe, "no-such-job"), "offer_gone");
  await pool.query("UPDATE players SET energy = 5");
  await refused(train(pool, zoe, "shooting"), "no_energy");
  // Tired legs can still work.
  expect((await work(zoe, (await read(zoe)).jobs[0]!.job)).statusCode).toBe(200);
  game.wait(1);
  await collect(zoe);
  expect((await ask(zoe, "juggling")).statusCode).toBe(400);
  // Stamina takes twice as much.
  await pool.query("UPDATE players SET energy = 19, energy_at = $1", [game.clock.now]);
  await refused(train(pool, zoe, "stamina"), "no_energy");
  expect((await train(pool, zoe, "heading")).json()).toMatchObject({ energy: 9 });
  await checkLedger(pool);
}));

test("changing position recomputes the talent", () => withSchema(async (pool) => {
  const { game, zoe } = await guest(pool);
  await train(pool, zoe, "shooting");
  game.wait(1);
  expect((await collect(zoe)).talent).toBe(62);
  await zoe.send("PATCH", "/api/player", { position: "goalkeeper" });
  expect((await read(zoe)).talent).toBe(50);
  await zoe.send("PATCH", "/api/player", { look: LOOK });
  expect((await read(zoe)).talent).toBe(50);
  // What was learnt in the first position is not lost.
  await zoe.send("PATCH", "/api/player", { position: "midfielder" });
  expect(await read(zoe)).toMatchObject({ talent: 53, skills: { shooting: 15 } });
}));

test("progress needs a session", () => withSchema(async (pool) => {
  const visitor = (await startGame(pool)).browser();
  for (const answer of [await visitor.send("GET", "/api/progress"), await ask(visitor, "shooting")]) {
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
