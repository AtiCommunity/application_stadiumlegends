import { randomBytes } from "node:crypto";
import type pg from "pg";
import { expect, test } from "vitest";
import type { Me, Progress, Shop } from "../src/api.ts";
import { ITEMS } from "../src/content/items.ts";
import { migrate } from "../src/db/migrate.ts";
import { SETTINGS } from "../src/game/settings.ts";
import { SKILLS } from "../src/game/skills.ts";
import { renewRanking } from "../src/rankings/daily.ts";
import { endSeason } from "../src/leagues/seasons.ts";
import { transaction } from "../src/db/pool.ts";
import { checkTestMode } from "../src/test-mode.ts";
import { withSchema } from "./helpers/db.ts";
import { found } from "./helpers/clubs.ts";
import { player, startGame, train } from "./helpers/game.ts";

const latestMail = async (browser: ReturnType<Awaited<ReturnType<typeof startGame>>["browser"]>) => {
  const answer = await browser.send("GET", "/api/test/mail");
  return answer.json<{ link?: string; error?: string }>();
};

async function guest(pool: pg.Pool, testMode = true) {
  const game = await startGame(pool, { testMode });
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  const use = (action: string) => zoe.send("POST", "/api/test", { action });
  const gain = (kind: string, amount: number) => zoe.send("POST", "/api/test/gain", { gain: kind, amount });
  const read = async () => (await zoe.send("GET", "/api/progress")).json<Progress>();
  const shop = async () => (await zoe.send("GET", "/api/shop")).json<Shop>();
  return { zoe, use, gain, read, shop };
}

test("outside the test mode, there is no shortcut and nothing mentions it", () => withSchema(async (pool) => {
  const { zoe, use, gain } = await guest(pool, false);
  expect((await use("finish")).statusCode).toBe(404);
  expect((await use("world")).statusCode).toBe(404);
  expect((await gain("coins", 1000)).statusCode).toBe(404);
  expect((await zoe.send("GET", "/api/me")).json()).not.toHaveProperty("testMode");
}));

test("the site learns that it is in test mode", () => withSchema(async (pool) => {
  const { zoe } = await guest(pool);
  expect((await zoe.send("GET", "/api/me")).json<Me>().testMode).toBe(true);
}));

test("without a mail server, a guest signs up and finds a lost password again from the latest e-mail", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true, mail: false });
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  expect(await latestMail(zoe)).toEqual({ error: "no_mail" });

  const [first, second] = [randomBytes(8).toString("hex"), randomBytes(8).toString("hex")];
  const email = "zoe@mail.example";
  expect((await zoe.send("POST", "/api/account/sign-up", { email, password: first, locale: "en" })).statusCode).toBe(202);
  const confirm = (await latestMail(zoe)).link!;
  expect(confirm).toMatch(/^\/confirm#token=/);
  const token = confirm.split("=")[1]!;
  expect((await zoe.send("POST", "/api/account/confirm", { token })).statusCode).toBe(204);
  expect((await zoe.send("GET", "/api/me")).json()).toMatchObject({ account: "permanent", email });

  // On another device, without a player.
  const phone = game.browser();
  await phone.send("POST", "/api/account/forgot", { email, locale: "en" });
  const reset = (await latestMail(phone)).link!;
  expect(reset).toMatch(/^\/reset#token=/);
  expect((await phone.send("POST", "/api/account/reset", { token: reset.split("=")[1]!, password: second })).statusCode).toBe(204);
  expect((await phone.send("GET", "/api/me")).json()).toMatchObject({ account: "permanent", player: { nickname: "Zoé" } });
  expect(game.log()).not.toContain(token);
}));

test("the real game never shows its e-mails, and still needs a mail server", () => withSchema(async (pool) => {
  const game = await startGame(pool, { mail: false });
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  const password = randomBytes(8).toString("hex");
  expect((await zoe.send("POST", "/api/account/sign-up", { email: "zoe@mail.example", password, locale: "en" })).statusCode).toBe(503);
  expect((await zoe.send("GET", "/api/test/mail")).statusCode).toBe(404);
}));

test("finishing an activity gives its usual reward", () => withSchema(async (pool) => {
  const { zoe, use } = await guest(pool);
  await train(pool, zoe, "shooting");
  expect((await use("finish")).statusCode).toBe(204);
  expect((await zoe.send("POST", "/api/progress/collect")).json()).toMatchObject({
    activity: null, skills: { shooting: 15 }, reward: { kind: "training", skill: "shooting", points: 5 },
  });
  // Nothing under way: nothing happens.
  expect((await use("finish")).statusCode).toBe(204);
}));

test("coins are added, and the ledger knows", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("coins", 1000);
  expect((await read()).coins).toBe(1100);
  expect((await pool.query("SELECT sum(amount)::int AS total FROM ledger")).rows).toEqual([{ total: 1100 }]);
}));

test("popularity climbs one level at a time, past the tenth", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("popularity", 1);
  expect((await read()).popularity).toEqual({ level: 2, points: 20, next: 60 });
  for (let time = 0; time < 9; time++) await gain("popularity", 1);
  expect((await read()).popularity).toEqual({ level: 11, points: 1380, next: 1690 });
}));

test("a new day gives back the energy and fills the shop again", () => withSchema(async (pool) => {
  const { zoe, use, read, shop } = await guest(pool);
  await train(pool, zoe, "shooting");
  await use("day");
  expect((await read()).energy).toBe(100);
  // Drawn at random: several days cannot all show the same items.
  const days = new Set<string>();
  for (let day = 0; day < 8; day++) {
    await use("day");
    const { items } = await shop();
    expect(items).toHaveLength(8);
    days.add(items.join());
  }
  expect(days.size).toBeGreaterThan(1);
}));

test("a match can be played at once, and lasts a minute and a half", () => withSchema(async (pool) => {
  const { use, read } = await guest(pool);
  expect((await use("match")).statusCode).toBe(204);
  const { match } = await read();
  expect(match).toMatchObject({ endsAt: "2027-01-04T12:01:30.000Z", settled: false });
  expect((await pool.query("SELECT kind FROM matches WHERE id = $1", [match!.id])).rows).toEqual([{ kind: "friendly" }]);
}));

test("the energy is filled or emptied at once", () => withSchema(async (pool) => {
  const { use, read } = await guest(pool);
  await use("tired");
  expect((await read()).energy).toBe(0);
  await use("energy");
  expect((await read()).energy).toBe(100);
}));

test("the skills of the position go past 100, with the popularity that usually comes with them", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("form", 50);
  await gain("form", 50);
  // A talent of 550.
  expect(await read()).toMatchObject({ skills: { shooting: 110, stamina: 110 }, popularity: { level: 7 } });
  await gain("popularity", 10);
  await gain("form", 50);
  expect((await read()).popularity.level).toBe(17);
}));

test("skills can climb alone, without the popularity", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("skills", 5000);
  expect(await read()).toMatchObject({ skills: { shooting: 5010, stamina: 5010 }, popularity: { level: 1 } });
}));

test("repeated gains stop before what the database can hold", () => withSchema(async (pool) => {
  const { zoe, gain, read } = await guest(pool);
  for (const kind of ["coins", "stars", "form", "skills", "popularity"]) {
    for (let time = 0; time < 2; time++) expect((await gain(kind, 10_000_000)).statusCode).toBe(204);
  }
  await pool.query("UPDATE players SET coins = 1999999999");
  expect((await gain("coins", 10_000_000)).statusCode).toBe(204);
  expect((await gain("coins", 1)).statusCode).toBe(204);
  expect(await read()).toMatchObject({ coins: 2_000_000_000, skills: { shooting: 10_000_000 }, popularity: { level: 10_000 } });
  expect((await zoe.send("GET", "/api/shop")).statusCode).toBe(200);
}));

test("a gain needs a known kind and a whole, positive and reasonable amount", () => withSchema(async (pool) => {
  const { zoe, gain } = await guest(pool);
  for (const amount of [0, -5, 1.5, 10_000_001]) expect((await gain("coins", amount)).statusCode).toBe(400);
  expect((await gain("trophies", 1)).statusCode).toBe(400);
  expect((await zoe.send("POST", "/api/test/gain", { gain: "coins" })).statusCode).toBe(400);
}));

test("popularity climbs ten levels at once", () => withSchema(async (pool) => {
  const { gain, read } = await guest(pool);
  await gain("popularity", 10);
  expect((await read()).popularity).toMatchObject({ level: 11, points: 1380 });
}));

test("the next spin is the one of the seventh day", () => withSchema(async (pool) => {
  const { zoe, use, read } = await guest(pool);
  await zoe.send("POST", "/api/daily/spin");
  await use("gift");
  expect((await read()).spin).toEqual({ day: 7, ready: true });
  expect((await zoe.send("POST", "/api/daily/spin")).json()).toMatchObject({ daily: { day: 7, bonus: SETTINGS.daily.stars.at(-1) } });
}));

test("the shops get other items, and can be renewed for free again", () => withSchema(async (pool) => {
  const { zoe, use, gain, shop } = await guest(pool);
  await gain("popularity", 10);
  await zoe.send("POST", "/api/shop/renew", { counter: "gear" });
  const before = await shop();
  await use("shops");
  const after = await shop();
  expect(after.items).not.toEqual(before.items);
  expect(after.freeRenewal).toBe(true);
}));

test("legendary items come one after another until the player has them all", () => withSchema(async (pool) => {
  const { use, shop } = await guest(pool);
  const all = Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary");
  for (let time = 0; time <= all.length; time++) expect((await use("legendary")).statusCode).toBe(204);
  expect((await shop()).owned.map(({ item }) => item).toSorted()).toEqual(all.toSorted());
}));

test("the upgrades of the club climb by ten and stop at the last level", () => withSchema(async (pool) => {
  const { use } = await guest(pool);
  const levels = async () => (await pool.query("SELECT stadium, coach, manager FROM clubs JOIN club_members ON club_id = id")).rows;
  await use("club");
  expect(await levels()).toEqual([{ stadium: 10, coach: 10, manager: 10 }]);
  for (let time = 0; time < 10; time++) await use("club");
  expect(await levels()).toEqual([{ stadium: 100, coach: 100, manager: 100 }]);
}));

test("starting again brings back a new player, and the ledger still adds up", () => withSchema(async (pool) => {
  const { zoe, use, gain, read, shop } = await guest(pool);
  for (const kind of ["coins", "stars", "form", "popularity"]) expect((await gain(kind, 10)).statusCode).toBe(204);
  await use("legendary");
  expect((await read()).stars).toBe(10);
  await train(pool, zoe, "shooting");
  await use("tired");
  await zoe.send("POST", "/api/physio");
  await use("finish");
  await zoe.send("POST", "/api/progress/settle");
  expect(await read()).toMatchObject({ physioWaiting: 25, activity: { gains: { kind: "training" } } });
  expect((await use("reset")).statusCode).toBe(204);
  expect(await read()).toMatchObject({ coins: 100, stars: 0, energy: 100, physioWaiting: 0, activity: null, skills: { shooting: 10 }, popularity: { level: 1, points: 0 } });
  expect((await shop()).owned).toEqual([]);
  expect((await pool.query("SELECT currency, amount, reason FROM ledger")).rows).toEqual([{ currency: "coins", amount: 100, reason: "start" }]);
}));

/**
 * Everything stored about a player and their club. A new column or table fails the test below until it is added here:
 * either to KEPT, or with a value in MADE or FILL, and then starting again must undo it.
 */
const KEPT = {
  players: ["account_id", "nickname", "nickname_key", "position", "look", "created_at", "nationality"],
  club_members: ["account_id", "club_id", "role", "hired", "joined_at", "place", "tailor", "number", "read_message"],
  clubs: ["id", "game", "side", "name", "name_key", "crest", "open", "founded_at", "formation", "shirt", "words"],
};
/** The account, what was said to others, and what the whole league shares. */
const KEPT_TABLES = [
  "blocked_senders", "club_members", "club_messages", "fictional_players", "league_places", "letters", "players", "reports", "season_results", "sessions", "tokens",
];
const LATER = "2030-01-01T00:00:00Z";
const MADE: Record<keyof typeof KEPT, Record<string, unknown>> = {
  players: {
    ...Object.fromEntries(SKILLS.map((skill) => [skill, 77])),
    won: 7, drawn: 7, lost: 7, goals: 7, shots: 7, saves: 7, blocks: 7, clean_sheets: 7, duels_won: 7, passes: 7, dribbles: 7,
    talent_points: 7777, popularity: 777, coins: 777, stars: 77, energy: 7, energy_at: LATER, energy_day: "2030-01-01", physio_visits: 2, physio_waiting: 2, trainings_today: 3,
    job_draw: 7, training_draw: 7, training_combo: 7, training_last: "shooting", skill_parts: { shooting: 7 },
    shop_items: ["made"], shop_until: LATER, snacks: ["made"], snacks_until: LATER, free_renewals: { gear: "2030-01-01" },
    drinks: { match: { id: "made", until: LATER } }, eaten: { shooting: 7 }, visit_day: "2030-01-01", visit_streak: 7,
    founded_club: true, passing_style: "long", tackling_style: "hard", words: "made",
  },
  club_members: { left_at: LATER },
  clubs: { coins: 777, stars: 77, stadium: 7, coach: 7, manager: 7, tactic: "attacking", friendly_day: "2030-01-01" },
};
/** Drawn or dated again: another value than the one made is enough. */
const DRAWN = ["shop_items", "shop_until", "snacks", "snacks_until", "energy_at"];
const ME = "(SELECT account_id FROM players)";
const MY_CLUB = "(SELECT club_id FROM club_members)";
/** A new player already has a match and a first line in the ledger. */
const FILL: Record<string, string | null> = {
  activities: `INSERT INTO activities (account_id, kind, subject, coins, started_at, ends_at) VALUES (${ME}, 'training', 'shooting', 0, now(), now())`,
  club_ledger: `INSERT INTO club_ledger (club_id, account_id, amount, reason, created_at) VALUES (${MY_CLUB}, ${ME}, 7, 'donation', now())`,
  club_requests: `INSERT INTO club_requests (club_id, account_id, asked_at) VALUES (${MY_CLUB}, ${ME}, now())`,
  daily_ranks: `INSERT INTO daily_ranks (account_id, rank) VALUES (${ME}, 7)`,
  ledger: null,
  match_players: null,
  owned_items: `INSERT INTO owned_items (account_id, item, bought_at) VALUES (${ME}, 'made', now())`,
  trophies: `WITH season AS (INSERT INTO seasons (starts_on) VALUES ('2026-12-07') RETURNING id)
    INSERT INTO trophies (account_id, season_id, kind, rank, club, stars) SELECT ${ME}, id, 'podium', 1, '{}', 7 FROM season`,
};

test.for(["reset", "world"])("%s undoes everything that the player and their club have made", (action) => withSchema(async (pool) => {
  const { zoe, use } = await guest(pool);
  const tables = Object.keys(KEPT) as (keyof typeof KEPT)[];
  const row = async (table: string) => (await pool.query<Record<string, unknown>>(
    `SELECT * FROM ${table}${table === "clubs" ? ` WHERE id = ${MY_CLUB}` : ""}`)).rows[0]!;
  const count = async (table: string) => (await pool.query(`SELECT 1 FROM ${table}`)).rows.length;

  const { rows: about } = await pool.query<{ name: string }>(
    `SELECT DISTINCT table_name AS name FROM information_schema.columns
     WHERE table_schema = current_schema() AND column_name ~ '^(account|club|sender|recipient|reporter|author)_id$'`);
  expect(about.map(({ name }) => name).toSorted()).toEqual([...KEPT_TABLES, ...Object.keys(FILL)].toSorted());
  for (const [table, fill] of Object.entries(FILL)) {
    if (fill) await pool.query(fill);
    expect(await count(table), table).toBeGreaterThan(0);
  }

  const fresh = new Map<string, Record<string, unknown>>();
  for (const table of tables) {
    const before = await row(table);
    fresh.set(table, before);
    expect([...KEPT[table], ...Object.keys(MADE[table])].toSorted(), table).toEqual(Object.keys(before).toSorted());
    await pool.query(
      `UPDATE ${table} SET ${Object.keys(MADE[table]).map((column, index) => `${column} = $${index + 1}`).join(", ")}${table === "clubs" ? ` WHERE id = ${MY_CLUB}` : ""}`,
      Object.values(MADE[table]));
  }

  expect((await use(action)).statusCode).toBe(204);

  for (const table of Object.keys(FILL)) expect(await count(table), table).toBe(table === "ledger" ? 1 : 0);
  for (const table of tables) {
    const after = await row(table);
    for (const column of Object.keys(after)) {
      if (DRAWN.includes(column)) expect(JSON.stringify(after[column]), column).not.toMatch(/made|2030/);
      else expect(after[column], column).toEqual(fresh.get(table)![column]);
    }
  }
  expect((await zoe.send("GET", "/api/matches/latest")).json()).toBeNull();
}));

test("starting again leaves the other members of the club alone", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true });
  const [zoe, max] = [game.browser(), game.browser()];
  await zoe.send("POST", "/api/player", player("Zoé"));
  await max.send("POST", "/api/player", player("Max"));
  await max.send("POST", "/api/test/gain", { gain: "coins", amount: 1000 });
  await max.send("POST", "/api/test", { action: "legendary" });
  await pool.query("UPDATE club_members SET club_id = (SELECT min(club_id) FROM club_members)");
  const his = async () => {
    const answers = [];
    for (const path of ["/api/progress", "/api/shop", "/api/matches/latest"]) answers.push((await max.send("GET", path)).json());
    return answers;
  };
  const before = await his();
  await zoe.send("POST", "/api/test", { action: "reset" });
  expect(await his()).toEqual(before);
}));

/** What the first day of the whole server leaves alone. A new table fails the test below until it is here or in REMADE. */
const WORLD_KEPT = [
  "accounts", "admin_log", "blocked_senders", "club_members", "club_messages", "game_days", "kick_offs", "letters", "reports", "schema_migrations", "sessions", "settings", "tokens",
];
const WORLD_REMADE = ["clubs", "fictional_players", "league_places", "matches", "players", "season_results", "seasons", ...Object.keys(FILL)];

test("the whole server goes back to its first day, for everybody", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true });
  const now = game.clock.now;
  const { rows: tables } = await pool.query<{ name: string }>("SELECT table_name AS name FROM information_schema.tables WHERE table_schema = current_schema()");
  expect(tables.map(({ name }) => name).toSorted()).toEqual([...WORLD_KEPT, ...WORLD_REMADE].toSorted());

  const players = [game.browser(), game.browser(), game.browser()];
  for (const [index, name] of ["Zoé", "Max", "Léo"].entries()) await players[index]!.send("POST", "/api/player", player(name));
  const [zoe, max, leo] = players as [typeof players[0], typeof players[0], typeof players[0]];
  const world = async () => ({
    leagues: (await pool.query("SELECT level, division, count(club_id)::int AS clubs, sum(played)::int AS played FROM league_places GROUP BY 1, 2 ORDER BY 1, 2")).rows,
    best: (await pool.query("SELECT max(talent_points)::int AS best FROM fictional_players JOIN league_places USING (club_id)")).rows[0].best as number,
    names: (await pool.query("SELECT account_id, nickname, club_id, role FROM players JOIN club_members USING (account_id) ORDER BY 1")).rows,
  });
  // Seen before the game starts to move, the leagues are those of a new server.
  await transaction(pool, (client) => endSeason(client, now));
  await transaction(pool, (client) => renewRanking(client, now));
  await pool.query("UPDATE accounts SET email = 'player' || id || '@mail.example', password_hash = 'none'");
  await max.send("POST", "/api/test/gain", { gain: "coins", amount: 1_000_000 });
  expect((await found(max, "Les Vrais")).statusCode).toBe(201);
  const first = await world();

  for (const browser of players) await browser.send("POST", "/api/test/gain", { gain: "form", amount: 500_000 });
  for (const action of ["day", "club", "round", "season", "round", "match"]) expect((await zoe.send("POST", "/api/test", { action })).statusCode, action).toBe(204);
  // A league that only opened since, with a reserve side.
  await pool.query("INSERT INTO clubs (game, side) VALUES ('goat', 2)");
  await pool.query("INSERT INTO league_places (level, division, slot, club_id) SELECT 3, 1, 0, id FROM clubs WHERE side = 2");
  expect((await world()).best).toBeGreaterThan(100_000);

  expect((await leo.send("POST", "/api/test", { action: "world" })).statusCode).toBe(204);

  const again = await world();
  expect(again).toEqual({ ...first, best: again.best });
  expect(again.best).toBeLessThan(5_000);
  for (const table of ["matches", "match_players", "trophies", "season_results", "club_ledger", "owned_items"]) {
    expect((await pool.query(`SELECT 1 FROM ${table}`)).rows, table).toEqual([]);
  }
  expect((await pool.query("SELECT rounds, ended_at FROM seasons")).rows).toEqual([{ rounds: 0, ended_at: null }]);
  expect((await pool.query("SELECT 1 FROM clubs WHERE side > 1 OR stadium + coach + manager + coins + stars > 0")).rows).toEqual([]);
  for (const browser of players) {
    expect((await browser.send("GET", "/api/progress")).json()).toMatchObject({ coins: 100, stars: 0, match: null, skills: { shooting: 10 }, popularity: { level: 1 } });
  }

  expect((await zoe.send("GET", "/api/matches/latest")).json()).toBeNull();
  expect((await zoe.send("GET", "/api/rankings/players")).statusCode).toBe(200);

  // The next day does not bring the old level back, and the game goes on.
  await transaction(pool, (client) => renewRanking(client, now));
  expect((await world()).best).toBe(again.best);
  for (const action of ["round", "match", "season"]) expect((await zoe.send("POST", "/api/test", { action })).statusCode, action).toBe(204);
}));

test("an unknown shortcut and a visitor without a player are refused", () => withSchema(async (pool) => {
  const game = await startGame(pool, { testMode: true });
  const visitor = game.browser();
  expect((await visitor.send("POST", "/api/test", { action: "win" })).statusCode).toBe(400);
  expect((await visitor.send("POST", "/api/test", { action: "finish" })).statusCode).toBe(401);
  expect((await visitor.send("POST", "/api/test", { action: "world" })).statusCode).toBe(401);
}));

test("a database never goes from the real game to the test mode, nor back", () => withSchema(async (pool) => {
  await migrate(pool);
  await checkTestMode(pool, false);
  await checkTestMode(pool, true);
  await checkTestMode(pool, true);
  await expect(checkTestMode(pool, false)).rejects.toThrow("TEST_MODE");
}));

test("a database that already has real players refuses the test mode", () => withSchema(async (pool) => {
  await guest(pool, false);
  await expect(checkTestMode(pool, true)).rejects.toThrow("real players");
}));
