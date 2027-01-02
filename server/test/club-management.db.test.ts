import type pg from "pg";
import { expect, test } from "vitest";
import type { Club, Progress } from "../src/api.ts";
import { transaction } from "../src/db/pool.ts";
import { FORMATIONS } from "../src/game/formation.ts";
import type { Lineup } from "../src/game/match.ts";
import { playNow } from "../src/matches/friendlies.ts";
import { deleteAccount } from "../src/accounts/permanent.ts";
import { appointSuccessors, closeEmptyClubs } from "../src/clubs/succession.ts";
import { type Browser, clubOf, code, CREST, crowd, found, type Game, give, join, leave, me, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { startGame, train } from "./helpers/game.ts";

/** Zoé founded the club, Ada then Bob joined it. Each came on their own day. */
async function team(pool: pg.Pool) {
  const game = await startGame(pool);
  const [zoe, ada, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Ada"), await member(game, pool, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  for (const browser of [ada, bob]) {
    game.wait(0.01);
    await join(browser, id);
  }
  const ids = Object.fromEntries((await clubOf(zoe)).people.map((person) => [person.nickname, person.id])) as Record<"Zoé" | "Ada" | "Bob", number>;
  return { game, zoe, ada, bob, id, ids };
}

const donate = (browser: Browser, coins: number) => browser.send("POST", "/api/club/donate", { coins });
const donateStars = (browser: Browser, stars: number) => browser.send("POST", "/api/club/donate", { stars });
const upgrade = (browser: Browser, what: string) => browser.send("POST", "/api/club/upgrade", { upgrade: what });
const appoint = (browser: Browser, id: number, role: string) => browser.send("POST", `/api/club/members/${id}/role`, { role });
const exclude = (browser: Browser, id: number) => browser.send("DELETE", `/api/club/members/${id}`);
const answer = (browser: Browser, id: number, accept: boolean) => browser.send("POST", `/api/club/requests/${id}`, { accept });
const lineUp = (browser: Browser, places: (number | null)[], formation = "4-3-3", tactic = "balanced") => browser.send("PUT", "/api/club/lineup", { formation, tactic, places });
const coinsOf = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>().coins;
const roles = async (browser: Browser) => (await clubOf(browser)).people.map(({ nickname, role }) => `${nickname}: ${role}`);
const NOBODY: null[] = Array.from({ length: 11 }, () => null);
/** The club's balance is always the sum of its movements. */
async function balanced(pool: pg.Pool) {
  const { rows } = await pool.query("SELECT coins - coalesce((SELECT sum(amount) FROM club_ledger WHERE club_id = c.id AND currency = 'coins'), 0)::int AS gap, stars - coalesce((SELECT sum(amount) FROM club_ledger WHERE club_id = c.id AND currency = 'stars'), 0)::int AS dark FROM clubs c");
  expect(rows.every(({ gap, dark }) => gap === 0 && dark === 0)).toBe(true);
}
const visit = async (game: Game, ...browsers: Browser[]) => {
  for (const browser of browsers) await browser.send("GET", "/api/me");
  return game.clock.now;
};

test("a donation leaves the player and reaches the club in one go, and only the club sees it", () => withSchema(async (pool) => {
  const { game, ada, bob, id } = await team(pool);
  expect((await donate(ada, 60)).json<Club>()).toMatchObject({
    levels: { stadium: 0, coach: 0, manager: 0 },
    inside: { coins: 60, prices: { stadium: 110, coach: 110, manager: 110 }, movements: [{ nickname: "Ada", currency: "coins", amount: 60, reason: "donation" }] },
  });
  expect(await coinsOf(ada)).toBe(40);
  expect((await clubOf(bob)).inside!.movements).toHaveLength(1);
  expect(code(await donate(ada, 41))).toEqual([409, "no_coins"]);
  for (const coins of [9, 0, -10, 10.5, "50", 1e12]) expect((await ada.send("POST", "/api/club/donate", { coins })).statusCode, String(coins)).toBe(400);
  const stranger = await member(game, pool, "Max");
  expect((await stranger.send("GET", `/api/clubs/${id}`)).json<Club>().inside).toBeNull();
  // Two presses never give more than what there is.
  await Promise.all([donate(bob, 60), donate(bob, 60)]);
  expect(await coinsOf(bob)).toBe(40);
  expect((await clubOf(bob)).inside!.coins).toBe(120);
  await balanced(pool);
}));

test("ten presses on upgrade buy what the money allows, never more, even while someone gives", () => withSchema(async (pool) => {
  const { zoe, ada } = await team(pool);
  await give(pool, "Ada", 2000);
  await donate(ada, 230);
  const answers = await Promise.all([...Array.from({ length: 10 }, () => upgrade(zoe, "coach")), donate(ada, 10)]);
  expect(answers.map(({ statusCode }) => statusCode).filter((status) => status === 200)).toHaveLength(3);
  const { inside, levels } = await clubOf(zoe);
  expect(levels).toEqual({ stadium: 0, coach: 2, manager: 0 });
  expect(inside).toMatchObject({ coins: 17, prices: { coach: 117 } });
  expect(inside!.movements).toContainEqual({ nickname: "Zoé", currency: "coins", amount: -113, reason: "coach", at: expect.any(String) });
  expect(code(await upgrade(zoe, "coach"))).toEqual([409, "no_club_coins"]);
  await pool.query("UPDATE clubs SET coach = 100 WHERE game IS NULL");
  expect(code(await upgrade(zoe, "coach"))).toEqual([409, "last_level"]);
  expect((await clubOf(zoe)).inside!.prices.coach).toBeNull();
  await balanced(pool);
}));

test("above level 50, upgrades also take stars, which the members give", () => withSchema(async (pool) => {
  const { zoe, ada } = await team(pool);
  await give(pool, "Ada", 5000);
  await pool.query("UPDATE players SET stars = 3 WHERE nickname = 'Ada'");
  await donate(ada, 2000);
  await pool.query("UPDATE clubs SET coach = 49 WHERE game IS NULL");
  expect((await upgrade(zoe, "coach")).json<Club>()).toMatchObject({ levels: { coach: 50 }, inside: { stars: 0 } });
  expect(code(await upgrade(zoe, "coach"))).toEqual([409, "no_club_stars"]);
  expect(code(await donateStars(ada, 4))).toEqual([409, "no_stars"]);
  for (const wrong of [{}, { stars: 0 }, { stars: 1, coins: 50 }]) expect((await ada.send("POST", "/api/club/donate", wrong)).statusCode).toBe(400);
  expect((await donateStars(ada, 3)).json<Club>().inside).toMatchObject({ stars: 3, movements: [{ nickname: "Ada", currency: "stars", amount: 3, reason: "donation" }, {}, {}] });
  expect((await ada.send("GET", "/api/progress")).json<Progress>().stars).toBe(0);
  const { inside, levels } = (await upgrade(zoe, "coach")).json<Club>();
  expect(levels.coach).toBe(51);
  expect(inside).toMatchObject({ stars: 2 });
  expect(inside!.movements).toContainEqual({ nickname: "Zoé", currency: "stars", amount: -1, reason: "coach", at: expect.any(String) });
  await balanced(pool);
}));

test("each role does what it may, and nothing else", () => withSchema(async (pool) => {
  const { game, zoe, ada, bob, id, ids } = await team(pool);
  await appoint(zoe, ids.Ada, "captain");
  await zoe.send("PATCH", "/api/club", { open: false });
  const actions = (asker: number): Record<string, (browser: Browser) => ReturnType<Browser["send"]>> => ({
    lineUp: (browser) => lineUp(browser, NOBODY),
    accept: (browser) => answer(browser, asker, false),
    appoint: (browser) => appoint(browser, ids.Bob, "member"),
    edit: (browser) => browser.send("PATCH", "/api/club", { open: false }),
    spend: (browser) => upgrade(browser, "coach"),
    exclude: (browser) => exclude(browser, ids.Bob),
  });
  const max = await member(game, pool, "Max");
  const outsider = await member(game, pool, "Eve");
  for (const [browser, allowed] of [[outsider, []], [bob, []], [ada, ["lineUp", "accept"]], [zoe, ["lineUp", "accept", "appoint", "edit", "spend", "exclude"]]] as const) {
    await join(max, id);
    const asker = (await pool.query<{ account_id: number }>("SELECT account_id FROM club_requests")).rows[0]!.account_id;
    for (const [name, act] of Object.entries(actions(asker))) {
      const [status, error] = code(await act(browser));
      if ((allowed as readonly string[]).includes(name)) expect([status, error], name).toEqual(name === "spend" ? [409, "no_club_coins"] : [200, null]);
      else expect([status, error], name).toEqual([409, "not_allowed"]);
    }
  }
  expect(await roles(zoe)).toEqual(["Zoé: president", "Ada: captain"]);
}));

test("requests: seen by those who may answer, accepted while there is room, and gone once the player chose another club", () => withSchema(async (pool) => {
  const { game, zoe, bob, id, ids } = await team(pool);
  await zoe.send("PATCH", "/api/club", { open: false, crest: { ...CREST, shape: 0 } });
  expect(await clubOf(zoe)).toMatchObject({ open: false, crest: { shape: 0 } });
  expect((await zoe.send("PATCH", "/api/club", { crest: { shape: 9 } })).statusCode).toBe(400);
  await zoe.send("PATCH", "/api/club", { words: " We run,  sometimes. " });
  expect((await zoe.send("PATCH", "/api/club", { words: "what a b1tch" })).json()).toEqual({ error: "message_refused" });
  await zoe.send("PATCH", "/api/club", { open: false });
  expect(await clubOf(zoe)).toMatchObject({ words: "We run, sometimes." });
  await zoe.send("PATCH", "/api/club", { words: "" });
  expect(await clubOf(zoe)).not.toHaveProperty("words");
  const [max, eve] = [await member(game, pool, "Max"), await member(game, pool, "Eve")];
  for (const browser of [max, eve]) await join(browser, id);
  const { requests } = (await clubOf(zoe)).inside!;
  expect(requests).toEqual([
    { id: expect.any(Number), nickname: "Max", position: "forward", talent: 50 }, { id: expect.any(Number), nickname: "Eve", position: "forward", talent: 50 }]);
  expect((await clubOf(bob)).inside!.requests).toBeNull();
  await crowd(pool, id, 15);
  expect(code(await answer(zoe, requests![0]!.id, true))).toEqual([409, "club_full"]);
  await exclude(zoe, ids.Bob);
  expect((await answer(zoe, requests![0]!.id, true)).json<Club>()).toMatchObject({ members: 18, inside: { requests: [{ nickname: "Eve" }] } });
  expect((await clubOf(max)).you).toEqual({ role: "member", hired: false });
  await found(eve, "Chez Eve");
  expect(code(await answer(zoe, requests![1]!.id, true))).toEqual([409, "request_gone"]);
  expect((await me(eve)).club.name).toBe("Chez Eve");
}));

test("the excluded are hired elsewhere at once, without any wait; nobody excludes themselves or a stranger", () => withSchema(async (pool) => {
  const { game, zoe, bob, ids } = await team(pool);
  expect((await exclude(zoe, ids.Bob)).json<Club>().members).toBe(2);
  expect(await clubOf(bob)).toMatchObject({ game: expect.any(String), you: { hired: true }, waitUntil: null });
  expect((await found(bob, "Vengeance")).statusCode).toBe(201);
  expect(code(await exclude(zoe, ids.Bob))).toEqual([409, "not_a_member"]);
  expect(code(await exclude(zoe, ids.Zoé))).toEqual([409, "not_allowed"]);
  expect(code(await appoint(zoe, ids.Zoé, "member"))).toEqual([409, "not_allowed"]);
  expect(code(await appoint(zoe, ids.Bob, "captain"))).toEqual([409, "not_a_member"]);
  await game.app.close();
}));

test("the president hands over, and the former one becomes captain", () => withSchema(async (pool) => {
  const { zoe, ada, ids } = await team(pool);
  await appoint(zoe, ids.Bob, "president");
  expect(await roles(ada)).toEqual(["Bob: president", "Zoé: captain", "Ada: member"]);
  expect(code(await appoint(zoe, ids.Bob, "member"))).toEqual([409, "not_allowed"]);
}));

test("a president who leaves is replaced by a captain before an older member", () => withSchema(async (pool) => {
  const { zoe, ada, ids } = await team(pool);
  await appoint(zoe, ids.Bob, "captain");
  await leave(zoe);
  expect(await roles(ada)).toEqual(["Bob: president", "Ada: member"]);
}));

test("a president absent for 14 days is replaced by someone who still comes, and returns as a member", () => withSchema(async (pool) => {
  const { game, zoe, ada, bob, ids } = await team(pool);
  await appoint(zoe, ids.Ada, "captain");
  game.wait(13);
  expect(await appointSuccessors(pool, await visit(game, bob))).toBe(0);
  game.wait(1.1);
  // The captain does not come any more either.
  expect(await appointSuccessors(pool, await visit(game, bob))).toBe(1);
  expect(await roles(bob)).toEqual(["Bob: president", "Ada: captain", "Zoé: member"]);
  expect(await appointSuccessors(pool, await visit(game, zoe, ada, bob))).toBe(0);
}));

test("a president is only replaced by someone seen in the last 7 days", () => withSchema(async (pool) => {
  const { game, ada, bob } = await team(pool);
  game.wait(6);
  await visit(game, ada);
  game.wait(8.1);
  expect(await appointSuccessors(pool, game.clock.now)).toBe(0);
  expect(await appointSuccessors(pool, await visit(game, bob))).toBe(1);
  expect((await roles(bob))[0]).toBe("Bob: president");
}));

test("a club without an active member for 14 days closes, and its last members are hired elsewhere", () => withSchema(async (pool) => {
  const { game, zoe, ada, bob, id } = await team(pool);
  const max = await member(game, pool, "Max");
  await found(max, "Toujours Là");
  game.wait(13.9);
  expect(await closeEmptyClubs(pool, await visit(game, max))).toBe(0);
  game.wait(0.2);
  expect(await appointSuccessors(pool, await visit(game, max))).toBe(0);
  expect(await closeEmptyClubs(pool, game.clock.now)).toBe(1);
  expect((await zoe.send("GET", `/api/clubs/${id}`)).statusCode).toBe(404);
  for (const browser of [zoe, ada, bob]) expect(await clubOf(browser)).toMatchObject({ game: expect.any(String), you: { role: "member", hired: true }, waitUntil: null });
  expect((await me(max)).club.name).toBe("Toujours Là");
}));

test("deleting an account keeps the club's money right, and its history without a name", () => withSchema(async (pool) => {
  const { zoe, ada, ids } = await team(pool);
  await donate(ada, 50);
  await deleteAccount(pool, ids.Ada);
  expect((await clubOf(zoe)).inside).toMatchObject({ coins: 50, movements: [{ nickname: null, amount: 50, reason: "donation" }] });
  await balanced(pool);
}));

test("the line-up keeps the wishes of the captains, fills the rest, and forgets those who leave", () => withSchema(async (pool) => {
  const { zoe, ada, bob, ids } = await team(pool);
  const wishes = [ids.Ada, ...NOBODY.slice(1)];
  const { lineup } = (await lineUp(zoe, wishes)).json<Club>().inside!;
  expect(lineup).toHaveLength(11);
  expect(lineup[0]).toEqual({ id: ids.Ada, wished: true, strength: 50 });
  expect(lineup.slice(8).map(({ id }) => id).toSorted()).toEqual([ids.Zoé, ids.Bob, null].toSorted());
  expect(lineup[5]).toEqual({ id: null, wished: false, strength: 50 });
  for (const wrong of [[ids.Ada, ids.Ada, ...NOBODY.slice(2)], NOBODY.slice(1), [999_999, ...NOBODY.slice(1)]]) {
    expect([400, 409]).toContain((await lineUp(zoe, wrong)).statusCode);
  }
  // Swapping two people is one change.
  await lineUp(zoe, [ids.Ada, ids.Bob, ...NOBODY.slice(2)]);
  expect((await lineUp(zoe, [ids.Bob, ids.Ada, ...NOBODY.slice(2)])).json<Club>().inside!.lineup.slice(0, 2).map(({ id }) => id)).toEqual([ids.Bob, ids.Ada]);
  await leave(bob);
  expect((await clubOf(ada)).inside!.lineup[0]).toEqual({ id: null, wished: false, strength: 50 });
}));

test("the captains choose a formation, which the club plays", () => withSchema(async (pool) => {
  const { zoe, ids } = await team(pool);
  expect((await clubOf(zoe)).formation).toBe("4-3-3");
  expect((await lineUp(zoe, NOBODY, "2-3-5")).statusCode).toBe(400);
  const { formation, inside } = (await lineUp(zoe, NOBODY, "5-4-1")).json<Club>();
  const { lineup } = inside!;
  expect(formation).toBe("5-4-1");
  // There are not enough places up front for everyone, but nobody stays out.
  expect(lineup.filter(({ id }) => id !== null)).toHaveLength(Object.keys(ids).length);
  const client = await pool.connect();
  try {
    const { rows: [club] } = await client.query<{ id: number }>("SELECT id FROM clubs WHERE game IS NULL");
    await playNow(client, club!.id, new Date("2027-01-04T12:00:00.000Z"));
    const { rows: [match] } = await client.query<{ home: Lineup; away: Lineup }>("SELECT home, away FROM matches ORDER BY id DESC LIMIT 1");
    expect(match!.home.players.map(({ position }) => position)).toEqual(FORMATIONS["5-4-1"]);
    expect(match!.away.players.map(({ position }) => position)).toEqual(FORMATIONS["4-3-3"]);
  } finally {
    client.release();
  }
}));

test("a club only plays the tactics that its coach knows", () => withSchema(async (pool) => {
  const { zoe } = await team(pool);
  expect(code(await lineUp(zoe, NOBODY, "4-3-3", "defensive"))).toEqual([409, "unknown_tactic"]);
  expect((await lineUp(zoe, NOBODY, "4-3-3", "magic")).statusCode).toBe(400);
  await pool.query("UPDATE clubs SET coach = 5 WHERE game IS NULL");
  expect((await lineUp(zoe, NOBODY, "4-3-3", "defensive")).json<Club>().inside!.tactic).toBe("defensive");
  const { rows: [club] } = await pool.query<{ id: number }>("SELECT id FROM clubs WHERE game IS NULL");
  const client = await pool.connect();
  try {
    await playNow(client, club!.id, new Date("2027-01-04T12:00:00.000Z"));
  } finally {
    client.release();
  }
  const { rows: [match] } = await pool.query<{ home: Lineup; away: Lineup }>("SELECT home, away FROM matches ORDER BY id DESC LIMIT 1");
  expect([match!.home.tactic, match!.away.tactic]).toEqual(["defensive", "balanced"]);
}));

test("the coach makes trainings less tiring, without changing what they give", () => withSchema(async (pool) => {
  const { zoe } = await team(pool);
  const trainings = async () => (await zoe.send("GET", "/api/progress")).json<Progress>().trainings;
  const before = await trainings();
  await pool.query("UPDATE clubs SET coach = 50 WHERE game IS NULL");
  const after = await trainings();
  expect(after).toEqual(before.map((offer) => ({ ...offer, energy: offer.energy * 0.75 })));
  await zoe.send("POST", "/api/training", { skill: after[0]!.skill });
  expect((await pool.query("SELECT energy FROM players WHERE nickname = 'Zoé'")).rows).toEqual([{ energy: 100 - after[0]!.energy }]);
}));

test("the manager raises the pay of jobs", () => withSchema(async (pool) => {
  const { zoe } = await team(pool);
  const jobs = async () => (await zoe.send("GET", "/api/progress")).json<Progress>().jobs.map(({ coinsPerHour }) => coinsPerHour);
  const before = await jobs();
  await pool.query("UPDATE clubs SET manager = 80 WHERE game IS NULL");
  (await jobs()).forEach((coins, index) => expect(coins / before[index]!).toBeCloseTo(1.8, 0.5));
}));

test("a club run by the game spends its donations on the cheapest upgrade by itself", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  await give(pool, "Zoé", 2000);
  expect((await donate(zoe, 240)).json<Club>()).toMatchObject({ game: expect.any(String), levels: { stadium: 1, coach: 1, manager: 0 }, inside: { coins: 20 } });
  expect((await donate(zoe, 90)).json<Club>()).toMatchObject({ levels: { stadium: 1, coach: 1, manager: 1 }, inside: { coins: 0 } });
  expect((await clubOf(zoe)).inside!.movements.filter(({ nickname }) => nickname === null)).toHaveLength(3);
  expect(code(await lineUp(zoe, NOBODY))).toEqual([409, "not_allowed"]);
  await balanced(pool);
}));

test("the president changes the shirt, and lets the members of their choice do it", () => withSchema(async (pool) => {
  const { zoe, ada, bob, id, ids } = await team(pool);
  const shirt = { pattern: "dots", colours: 3, trim: 7 };
  const wear = (browser: Browser, what: object = shirt) => browser.send("PUT", "/api/club/shirt", { shirt: what });
  const allow = (browser: Browser, member: number, allowed: boolean) => browser.send("POST", `/api/club/members/${member}/shirt`, { allowed });
  expect((await clubOf(zoe)).shirt).toBeNull();
  expect((await wear(zoe)).json<Club>().shirt).toEqual(shirt);
  // Everyone in the club wears it.
  expect((await me(bob)).club.shirt).toEqual(shirt);
  expect((await wear(zoe, { ...shirt, pattern: "invisible" })).statusCode).toBe(400);

  // An armband is not enough.
  await appoint(zoe, ids.Ada, "captain");
  for (const browser of [ada, bob]) expect(code(await wear(browser))).toEqual([409, "not_allowed"]);
  expect(code(await allow(ada, ids.Bob, true))).toEqual([409, "not_allowed"]);
  expect((await allow(zoe, ids.Bob, true)).json<Club>().inside!.tailors).toEqual([ids.Bob]);
  expect((await wear(bob, { ...shirt, trim: 1 })).json<Club>().shirt).toEqual({ ...shirt, trim: 1 });
  expect((await allow(zoe, ids.Bob, false)).json<Club>().inside!.tailors).toEqual([]);
  expect(code(await wear(bob))).toEqual([409, "not_allowed"]);

  // The right stays in the club when its owner leaves.
  await allow(zoe, ids.Bob, true);
  await leave(bob);
  expect(code(await wear(bob))).toEqual([409, "not_allowed"]);
  await pool.query("UPDATE club_members SET left_at = NULL");
  await join(bob, id);
  expect((await clubOf(bob)).inside!.tailors).toEqual([]);
}));

test("a match keeps the shirt of the day it was played", () => withSchema(async (pool) => {
  const { game, zoe, id } = await team(pool);
  const shirt = { pattern: "sash", colours: 2, trim: 5 };
  await zoe.send("PUT", "/api/club/shirt", { shirt });
  await transaction(pool, (client) => playNow(client, id, game.clock.now));
  await zoe.send("PUT", "/api/club/shirt", { shirt: { ...shirt, pattern: "plain" } });
  const { rows } = await pool.query("SELECT home_club, away_club FROM matches WHERE kind = 'friendly' ORDER BY id DESC LIMIT 1");
  expect([rows[0].home_club.shirt, rows[0].away_club.shirt]).toContainEqual(shirt);
}));
