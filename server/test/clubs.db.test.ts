import type pg from "pg";
import { expect, test } from "vitest";
import type { Club, ClubList, PlayerRanking, Progress } from "../src/api.ts";
import { deleteStaleGuests } from "../src/accounts/accounts.ts";
import { deleteAccount } from "../src/accounts/permanent.ts";
import { CLUBS } from "../src/content/clubs.ts";
import { outfitOf, totalSkills } from "../src/game/gear.ts";
import { SKILLS, STARTING_SKILLS, talentPoints } from "../src/game/skills.ts";
import { arrangePlaces } from "../src/leagues/places.ts";
import { transaction } from "../src/db/pool.ts";
import { playAll, playKickOff } from "../src/matches/kickoff.ts";
import { type Browser, clubOf, code, CREST, crowd, found, give, guest, join, leave, me, member } from "./helpers/clubs.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame } from "./helpers/game.ts";

const count = async (pool: pg.Pool, sql: string) => Number((await pool.query(`SELECT count(*) FROM ${sql}`)).rows[0].count);
const coinsOf = async (browser: Browser) => (await browser.send("GET", "/api/progress")).json<Progress>().coins;

/** Leaves no room in the clubs where newcomers arrive, except so many of them. Answers the first club left. */
async function fillLowestLevel(pool: pg.Pool, except = 0): Promise<number | undefined> {
  const { rows } = await pool.query<{ id: number; members: number }>(
    `SELECT p.club_id AS id, (SELECT count(*)::int FROM club_members m WHERE m.club_id = p.club_id) AS members FROM league_places p WHERE level = 2 ORDER BY p.club_id`);
  for (const { id, members } of rows.slice(except)) await crowd(pool, id, 11 - members);
  return rows.slice(0, except)[0]?.id;
}

test("the first new players share a game-run club, and reserve sides open once all are full", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  expect(await count(pool, "clubs")).toBe(48);
  for (const [index, name] of ["Ada", "Bob", "Cléo", "Dan"].entries()) {
    const { club } = await me(await guest(game, name));
    expect(club).toMatchObject({ side: 1, name: null, members: index + 1, open: true, crest: CLUBS[club.game!] });
  }
  await fillLowestLevel(pool);
  const { club } = await me(await guest(game, "Eve"));
  expect(club).toMatchObject({ side: expect.toSatisfy((side: number) => side > 1), members: 1 });
  expect(Object.keys(CLUBS)).toContain(club.game);
  expect((await me(await guest(game, "Fay"))).club.id).toBe(club.id);
}));

test("twelve players who arrive together never overfill a club", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const last = await fillLowestLevel(pool, 1);
  await Promise.all(Array.from({ length: 12 }, (_, index) => guest(game, `Player ${index}`)));
  const { rows } = await pool.query("SELECT club_id = $1 AS last, count(*)::int AS members FROM club_members JOIN players USING (account_id) WHERE nickname LIKE 'Player%' GROUP BY 1 ORDER BY 1", [last]);
  expect(rows).toEqual([{ last: false, members: 1 }, { last: true, members: 11 }]);
}));

test("founding a club makes its president, and only the first one is free", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const response = await found(zoe, "  Les   Bidons ", false);
  expect(response.statusCode).toBe(201);
  expect(response.json<Club>()).toMatchObject({
    game: null, side: 1, name: "Les Bidons", crest: CREST, members: 1, open: false, you: { role: "president", hired: false }, asked: false, waitUntil: null,
    people: [{ nickname: "Zoé", position: "forward", talent: 50, role: "president", active: true }],
  });
  expect((await me(zoe)).club.name).toBe("Les Bidons");
  expect(await coinsOf(zoe)).toBe(100);

  expect((await leave(zoe)).statusCode).toBe(204);
  expect(await count(pool, "clubs WHERE game IS NULL")).toBe(0);
  game.wait(1);
  expect(code(await found(zoe, "Les Bidons"))).toEqual([409, "no_coins"]);
  await give(pool, "Zoé", 905);
  expect((await found(zoe, "Les Bidons")).statusCode).toBe(201);
  expect(await coinsOf(zoe)).toBe(5);
  expect((await pool.query("SELECT sum(amount)::int AS sum FROM ledger")).rows[0].sum).toBe(5);
}));

test("club names follow the rules of nicknames, and two cannot look the same", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [one, two] = [await member(game, pool, "One"), await member(game, pool, "Two")];
  expect(code(await found(one, "AB"))).toEqual([400, "club_name_length"]);
  expect(code(await found(one, "A".repeat(25)))).toEqual([400, "club_name_length"]);
  expect(code(await found(one, "Goal <b>"))).toEqual([400, "club_name_characters"]);
  expect(code(await one.send("POST", "/api/clubs", { name: "Fine", crest: { ...CREST, symbol: "gone" }, open: true }))).toEqual([400, "invalid_request"]);
  expect((await found(one, "É".repeat(24))).statusCode).toBe(201);
  await found(two, "Étoile-du-Sud");
  const three = await member(game, pool, "Three");
  expect(code(await found(three, "etoile du sud"))).toEqual([409, "club_name_taken"]);
  expect((await found(three, "Étoile du Nord")).statusCode).toBe(201);
}));

test("guests stay in the clubs run by the game", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, bob] = [await member(game, pool, "Zoé"), await guest(game, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  expect(code(await found(bob, "Mes Bidons"))).toEqual([409, "guest"]);
  expect(code(await join(bob, id))).toEqual([409, "guest"]);
  const other = (await pool.query<{ id: number }>("SELECT id FROM clubs WHERE game IS NOT NULL AND id <> $1 LIMIT 1", [(await me(bob)).club.id])).rows[0]!;
  expect((await join(bob, other.id)).json<Club>()).toMatchObject({ id: other.id, you: { role: "member", hired: false } });
}));

test("an open club is joined at once, a closed one on request, which can be taken back", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, max, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Max"), await member(game, pool, "Bob")];
  const open = (await found(zoe, "Portes Ouvertes")).json<Club>();
  const closed = (await found(max, "Portes Closes", false)).json<Club>();
  expect((await join(bob, closed.id)).json<Club>()).toMatchObject({ id: closed.id, you: null, asked: true, members: 1 });
  expect((await join(bob, closed.id)).json<Club>().asked).toBe(true);
  expect(await count(pool, "club_requests")).toBe(1);
  expect((await bob.send("DELETE", `/api/clubs/${closed.id}/request`)).json<Club>().asked).toBe(false);
  await join(bob, closed.id);
  expect((await join(bob, open.id)).json<Club>()).toMatchObject({ members: 2, you: { role: "member", hired: false } });
  // Joining a club withdraws the other requests.
  expect(await count(pool, "club_requests")).toBe(0);
  expect((await clubOf(zoe)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Zoé", "president"], ["Bob", "member"]]);
  expect(code(await join(bob, closed.id))).toEqual([409, "in_club"]);
  expect(code(await found(bob, "Encore Un"))).toEqual([409, "in_club"]);
}));

test("the last place goes to one of those who press together", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  await crowd(pool, id, 16);
  const rivals = await Promise.all(["Ada", "Bob", "Dan"].map((name) => member(game, pool, name)));
  const answers = await Promise.all(rivals.map((browser) => join(browser, id)));
  expect(answers.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 409, 409]);
  for (const answer of answers) if (answer.statusCode === 409) expect(answer.json()).toEqual({ error: "club_full" });
  expect((await clubOf(zoe)).members).toBe(18);
}));

test("no wait after the club that hired you, 24 hours after any other", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, max, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Max"), await member(game, pool, "Bob")];
  const first = (await found(zoe, "Premier")).json<Club>();
  const second = (await found(max, "Second")).json<Club>();
  expect((await leave(bob)).statusCode).toBe(204);
  expect(code(await leave(bob))).toEqual([409, "no_club"]);
  expect((await join(bob, first.id)).statusCode).toBe(200);
  expect((await leave(bob)).statusCode).toBe(204);
  expect((await bob.send("GET", `/api/clubs/${second.id}`)).json<Club>()).toMatchObject({ you: null, waitUntil: "2027-01-05T12:00:00.000Z" });
  expect(code(await join(bob, second.id))).toEqual([409, "too_soon"]);
  expect(code(await found(bob, "Troisième"))).toEqual([409, "too_soon"]);
  game.wait(1 - 1 / 86_400);
  expect(code(await join(bob, second.id))).toEqual([409, "too_soon"]);
  game.wait(1 / 86_400);
  expect((await join(bob, second.id)).statusCode).toBe(200);
}));

test("without a club, everything but the club goes on", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, ada] = [await member(game, pool, "Zoé"), await member(game, pool, "Ada")];
  const { id } = (await found(ada, "Les Bidons")).json<Club>();
  const before = (await me(zoe)).club.id;
  await leave(zoe);
  expect(await me(zoe)).toMatchObject({ nickname: "Zoé", club: null, number: null });
  expect((await zoe.send("GET", "/api/players/Zoé")).json()).toMatchObject({ club: null, number: null });
  const progress = (await zoe.send("GET", "/api/progress")).json<Progress>();
  expect(progress).toMatchObject({ nextMatch: null, league: null, news: { chat: false, requests: false }, standing: { guest: false } });
  const job = progress.jobs[0]!;
  expect((await zoe.send("POST", "/api/jobs", { job: job.job, hours: 1 })).statusCode).toBe(200);
  const { players } = (await zoe.send("GET", "/api/rankings/players?fictional=hidden")).json<PlayerRanking>();
  expect(players.map(({ nickname, club }) => [nickname, club?.name ?? null]).toSorted()).toEqual([["Ada", "Les Bidons"], ["Zoé", null]]);
  expect((await zoe.send("GET", "/api/rankings/clubs")).json()).toMatchObject({ yours: null });
  // Nothing of a club is theirs any more, neither the one they left nor another.
  for (const club of [before, id]) expect((await zoe.send("GET", `/api/clubs/${club}/messages`)).statusCode).toBe(404);
  await pool.query("UPDATE players SET stars = 5");
  expect(code(await zoe.send("POST", `/api/clubs/${id}/friendly`))).toEqual([409, "no_club"]);
  expect(code(await zoe.send("POST", "/api/club/donate", { coins: 10 }))).toEqual([409, "not_allowed"]);
  // A new club gives a shirt again.
  expect((await join(zoe, id)).json<Club>().people).toHaveLength(2);
  expect((await me(zoe)).number).toBeGreaterThan(0);
}));

test("a kick-off leaves out those who have no club", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe] = [await member(game, pool, "Zoé"), await member(game, pool, "Ada")];
  await leave(zoe);
  await pool.query("DELETE FROM matches");
  await transaction(pool, (client) => playAll(client, game.clock.now, game.clock.now, 60));
  const { rows } = await pool.query("SELECT nickname FROM match_players JOIN players USING (account_id)");
  expect(rows).toEqual([{ nickname: "Ada" }]);
}));

test("a club never stays without a president: when they leave or delete their account, the longest-standing member takes over", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, ada, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Ada"), await member(game, pool, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  for (const browser of [ada, bob]) {
    game.wait(0.1);
    await join(browser, id);
  }
  await leave(zoe);
  expect((await clubOf(bob)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Ada", "president"], ["Bob", "member"]]);
  await deleteAccount(pool, (await clubOf(bob)).people[0]!.id);
  expect((await clubOf(bob)).people.map(({ nickname, role }) => [nickname, role])).toEqual([["Bob", "president"]]);
  await deleteAccount(pool, (await clubOf(bob)).people[0]!.id);
  expect(await count(pool, "clubs WHERE game IS NULL")).toBe(0);
}));

test("everyone leaving at the same time breaks nothing", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const all = await Promise.all(["Zoé", "Ada", "Bob", "Dan"].map((name) => member(game, pool, name)));
  const { id } = (await found(all[0]!, "Les Bidons")).json<Club>();
  for (const browser of all.slice(1)) await join(browser, id);
  const answers = await Promise.all([...all.slice(0, 3).map(leave), deleteAccount(pool, (await clubOf(all[3]!)).people.find(({ nickname }) => nickname === "Dan")!.id)]);
  expect(answers.slice(0, 3).map((answer) => answer!.statusCode)).toEqual([204, 204, 204]);
  expect(await count(pool, "clubs WHERE game IS NULL")).toBe(0);
  expect(await count(pool, "club_members")).toBe(3);
}));

test("the search finds player-run clubs by any part of their name, and the list suggests open ones with room", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const names = ["Étoile du Sud", "Sud Fromage", "Nord Club"];
  const presidents: Browser[] = [];
  for (const [index, name] of names.entries()) {
    const browser = await member(game, pool, `Player ${index}`);
    presidents.push(browser);
    await found(browser, name, name !== "Sud Fromage");
  }
  const list = async (search?: string) => (await presidents[0]!.send("GET", `/api/clubs${search === undefined ? "" : `?search=${encodeURIComponent(search)}`}`)).json<ClubList>();
  expect((await list("sud")).clubs.map(({ name }) => name).toSorted()).toEqual(["Sud Fromage", "Étoile du Sud"]);
  expect((await list("ETOILE DU")).clubs.map(({ name }) => name)).toEqual(["Étoile du Sud"]);
  for (const nothing of ["%", "_", "'; DROP"]) expect((await list(nothing)).clubs, nothing).toEqual([]);
  const suggested = await list();
  expect(suggested.clubs.map(({ name }) => name).toSorted()).toEqual(["Nord Club", "Étoile du Sud"]);
  // Each took the place of one of the 48.
  expect(suggested.gameRun).toHaveLength(45);
}));

test("nobody outside a club sees its coins, nor an address", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [zoe, bob] = [await member(game, pool, "Zoé"), await member(game, pool, "Bob")];
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  const seen = JSON.stringify([(await bob.send("GET", `/api/clubs/${id}`)).json(), (await bob.send("GET", "/api/clubs")).json()]);
  expect(seen).not.toMatch(/@|mail|coins|account|seen/i);
}));

test("unknown clubs, and requests without a session or with more than expected, are refused", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  for (const id of ["0", "-1", "999999", "abc", "9".repeat(30)]) {
    expect(code(await zoe.send("GET", `/api/clubs/${id}`)), id).toEqual([404, "not_found"]);
    expect(code(await zoe.send("POST", `/api/clubs/${id}/join`)), id).toEqual([404, "not_found"]);
  }
  expect(code(await zoe.send("POST", "/api/clubs", { name: "Fine", crest: CREST, open: true, coins: 5 }))).toEqual([400, "invalid_request"]);
  for (const [method, url] of [["GET", "/api/clubs"], ["GET", "/api/clubs/1"], ["POST", "/api/clubs/1/join"], ["POST", "/api/club/leave"]] as const) {
    expect(code(await game.browser().send(method, url))).toEqual([401, "no_session"]);
  }
}));

test("guests who never come back leave room, and a player who changes look keeps their club", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await guest(game, "Zoé");
  const { club } = await me(zoe);
  expect((await zoe.send("PATCH", "/api/player", { position: "defender" })).json()).toMatchObject({ position: "defender", club });
  expect((await game.browser().send("POST", "/api/player", player("Zoé"))).json()).toEqual({ error: "nickname_taken" });
  expect(await count(pool, "club_members")).toBe(1);
  game.wait(31);
  await deleteStaleGuests(pool, game.clock.now);
  expect([await count(pool, "club_members"), await count(pool, "clubs")]).toEqual([0, 48]);
}));

test("each member has a number of their own, that of their position when it is free", () => withSchema(async (pool) => {
  await startGame(pool);
  const { rows: [nap] } = await pool.query<{ id: number }>("SELECT id FROM clubs WHERE game = 'nap'");
  const { rows: [mud] } = await pool.query<{ id: number }>("SELECT id FROM clubs WHERE game = 'mud'");
  const positions = ["forward", "goalkeeper", "forward", "goalkeeper", "midfielder", "forward", "forward", "defender"];
  for (const [index, position] of positions.entries()) {
    const { rows: [account] } = await pool.query<{ id: number }>("INSERT INTO accounts (created_at, last_seen_at) VALUES (now(), now()) RETURNING id");
    await pool.query(
      `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, energy_at, ${SKILLS.join(", ")})
       VALUES ($1, $2, $2, $3, '{}', now(), 0, 0, 100, '2027-01-01', now(), ${SKILLS.map(() => 10).join(", ")})`, [account!.id, `p${index}`, position]);
    await pool.query("INSERT INTO club_members (account_id, club_id, hired, joined_at) VALUES ($1, $2, true, now())", [account!.id, nap!.id]);
  }
  const numbers = async (club: number) =>
    (await pool.query<{ number: number }>("SELECT number FROM club_members WHERE club_id = $1 ORDER BY account_id", [club])).rows.map(({ number }) => number);
  expect(await numbers(nap!.id)).toEqual([9, 1, 10, 12, 6, 11, 13, 2]);
  // The number stays in the club that one leaves, for the next who comes.
  await pool.query("UPDATE club_members SET club_id = $1 WHERE number = 13", [mud!.id]);
  await pool.query("UPDATE club_members SET role = 'captain' WHERE number = 12");
  expect([await numbers(mud!.id), await numbers(nap!.id)]).toEqual([[9], [9, 1, 10, 12, 6, 11, 2]]);
}));

test("the substitutes of a club are shown with it, are those of its matches, and give way to members", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game, pool, "Zoé");
  const { id } = (await found(zoe, "Les Bidons")).json<Club>();
  await pool.query("UPDATE players SET shooting = 200, heading = 200, dribbling = 200, sprint = 200, stamina = 200");
  const before = await clubOf(zoe);
  expect(before.substitutes).toHaveLength(10);
  expect(before.substitutes.every(({ talent }) => talent === 500)).toBe(true);
  expect(new Set([...before.substitutes, ...before.people].map(({ number }) => number)).size).toBe(11);
  for (const { place, talent } of before.substitutes) expect(before.inside!.lineup[place]).toEqual({ id: null, wished: false, strength: talent });

  await playKickOff(pool, new Date(game.clock.now.getTime() + 3_600_000));
  const { rows: [match] } = await pool.query("SELECT CASE WHEN home_club->>'name' = 'Les Bidons' THEN home ELSE away END AS side FROM matches WHERE 'Les Bidons' IN (home_club->>'name', away_club->>'name') ORDER BY id DESC LIMIT 1");
  for (const { place, name, number, position } of before.substitutes) expect(match.side.players[place]).toMatchObject({ name, number, position });

  await join(await member(game, pool, "Bob"), id);
  const after = await clubOf(zoe);
  expect(after.substitutes).toHaveLength(9);
  for (const { name } of after.substitutes) expect(before.substitutes.map((one) => one.name)).toContain(name);
}));

test("the gear of the best member counts for the substitutes too", () => withSchema(async (pool) => {
  const zoe = await member(await startGame(pool), pool, "Zoé");
  await found(zoe, "Les Bidons");
  await pool.query("INSERT INTO owned_items (account_id, item, worn, bought_at) SELECT account_id, 'bin-bag+100', true, now() FROM players");
  // Their sheet also counts it.
  const talent = Math.floor(talentPoints(totalSkills(STARTING_SKILLS, outfitOf(["bin-bag+100"]), "forward"), "forward") / 20);
  const { people, substitutes } = await clubOf(zoe);
  expect(people[0]!.position).toBe("forward");
  for (const one of substitutes) expect(one.talent).toBe(Math.floor(talent / 2));
}));

test("the fictional players of a club run by the game are shown in the same way", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const ada = await guest(game, "Ada");
  const client = await pool.connect();
  await arrangePlaces(client);
  client.release();
  const { people, substitutes } = await clubOf(ada);
  expect(substitutes).toHaveLength(11 - people.length);
  const { rows } = await pool.query("SELECT name FROM fictional_players WHERE club_id = (SELECT club_id FROM club_members LIMIT 1)");
  for (const { name } of substitutes) expect(rows).toContainEqual({ name });
}));
