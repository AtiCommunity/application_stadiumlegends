import type pg from "pg";
import { expect, test } from "vitest";
import type { Me, Progress, Shop, ShopAnswer } from "../src/api.ts";
import { FOODS } from "../src/content/foods.ts";
import { ITEMS } from "../src/content/items.ts";
import { itemBonus, itemOf, itemPrice, resalePrice, totalSkills, type Slot } from "../src/game/gear.ts";
import { popularityNeeded } from "../src/game/popularity.ts";
import { talent, talentPoints, STARTING_SKILLS } from "../src/game/skills.ts";
import { withSchema } from "./helpers/db.ts";
import { LOOK, player, startGame, train } from "./helpers/game.ts";

/** A guest with enough coins for the whole shop. The ledger knows where they come from. */
async function richGuest(pool: pg.Pool, coins = 10_000) {
  const game = await startGame(pool);
  const zoe = game.browser();
  await zoe.send("POST", "/api/player", player("Zoé"));
  await pool.query("UPDATE players SET coins = $1", [coins]);
  await pool.query("INSERT INTO ledger (account_id, currency, amount, reason, created_at) SELECT account_id, 'coins', $1, 'test', now() FROM players", [coins - 100]);
  const post = (action: string, body: object) => zoe.send("POST", `/api/shop/${action}`, body);
  return {
    game, zoe, post,
    shop: async () => (await zoe.send("GET", "/api/shop")).json<Shop>(),
    progress: async () => (await zoe.send("GET", "/api/progress")).json<Progress>(),
    outfit: async () => (await zoe.send("GET", "/api/me")).json<Me>().player!.outfit,
    done: async (action: string, body: object) => {
      const answer = await post(action, body);
      expect([answer.statusCode, answer.body]).toEqual([200, expect.any(String)]);
      return answer.json<ShopAnswer>();
    },
    refused: async (action: string, body: object, error: string) => {
      const answer = await post(action, body);
      expect([answer.statusCode, answer.json()]).toEqual([409, { error }]);
    },
    give: (item: string, worn = false) => pool.query(
      "INSERT INTO owned_items (account_id, item, worn, bought_at) SELECT account_id, $1, $2, now() FROM players", [item, worn]),
    ledger: async () => {
      const { rows: [row] } = await pool.query("SELECT coins, (SELECT sum(amount)::int FROM ledger) AS moved FROM players");
      expect(row.moved).toBe(row.coins);
    },
  };
}

const priceOf = (id: string) => itemPrice(ITEMS[id]!)!;
const talentWith = (...items: string[]) => {
  const skills = { ...STARTING_SKILLS };
  for (const id of items) for (const [skill, points] of Object.entries(itemBonus(ITEMS[id]!, "forward"))) skills[skill as keyof typeof skills] += points;
  return talent(talentPoints(skills, "forward"));
};

test("eight items, the same for ten hours, then others", () => withSchema(async (pool) => {
  const { game, shop } = await richGuest(pool);
  const first = await shop();
  expect(first).toMatchObject({ owned: [], drinks: [] });
  expect(first.items).toHaveLength(8);
  const left = Date.parse(first.renewsAt) - game.clock.now.getTime();
  expect(left).toBeGreaterThan(0);
  expect(left).toBeLessThanOrEqual(10 * 3_600_000);
  game.clock.now = new Date(Date.parse(first.renewsAt) - 1);
  expect(await shop()).toMatchObject({ items: first.items, renewsAt: first.renewsAt });
  game.clock.now = new Date(first.renewsAt);
  const second = await shop();
  expect(second.items).not.toEqual(first.items);
  expect(Date.parse(second.renewsAt) - Date.parse(first.renewsAt)).toBe(10 * 3_600_000);
}));

/** Today's free renewals are behind. */
const USED = `UPDATE players SET free_renewals = '{"gear": "2027-01-04", "snacks": "2027-01-04"}'`;

test("each shop can be renewed once a day for free", () => withSchema(async (pool) => {
  const { game, shop, done, refused, ledger } = await richGuest(pool);
  const first = await shop();
  expect([first.freeRenewal, first.snacks.freeRenewal]).toEqual([true, true]);
  const gear = (await done("renew", { counter: "gear" })).shop;
  expect([gear.freeRenewal, gear.snacks.freeRenewal]).toEqual([false, true]);
  expect(gear.items).not.toEqual(first.items);
  expect(gear.snacks).toEqual(first.snacks);
  await refused("renew", { counter: "gear" }, "no_stars");
  expect((await done("renew", { counter: "snacks" })).shop.snacks.freeRenewal).toBe(false);
  expect(await shop()).toMatchObject({ items: gear.items, freeRenewal: false, snacks: { freeRenewal: false } });
  await ledger();
  // At four in the morning in Paris.
  game.clock.now = new Date("2027-01-05T03:00:00Z");
  expect(await shop()).toMatchObject({ freeRenewal: true, snacks: { freeRenewal: true } });
}));

test("a star brings other items at once, for ten hours", () => withSchema(async (pool) => {
  const { game, zoe, shop, done, refused } = await richGuest(pool);
  await pool.query(USED);
  const first = await shop();
  await refused("renew", { counter: "gear" }, "no_stars");
  await pool.query("UPDATE players SET stars = 2");
  const answer = await done("renew", { counter: "gear" });
  expect(answer.progress).toMatchObject({ stars: 1, coins: 10_000 });
  expect(answer.shop.items).not.toEqual(first.items);
  expect(Date.parse(answer.shop.renewsAt) - game.clock.now.getTime()).toBe(10 * 3_600_000);
  expect(await shop()).toEqual(answer.shop);
  expect((await pool.query("SELECT amount FROM ledger WHERE reason = 'renewal'")).rows).toEqual([{ amount: -1 }]);
  // The last star cannot be spent twice.
  const both = await Promise.all([0, 1].map(() => zoe.send("POST", "/api/shop/renew", { counter: "gear" })));
  expect(both.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 409]);
}));

test("a new popularity level fills both shops at once with what it unlocks", () => withSchema(async (pool) => {
  const { game, zoe, shop, progress } = await richGuest(pool);
  // One point before level 4.
  await pool.query("UPDATE players SET popularity = 119");
  const before = await shop();
  await zoe.send("POST", "/api/jobs", { job: (await progress()).jobs[0]!.job, hours: 1 });
  game.clock.now = new Date(game.clock.now.getTime() + 3_600_000);
  expect((await zoe.send("POST", "/api/progress/collect")).json<Progress>().popularity.level).toBe(4);
  const after = await shop();
  expect(after.items).not.toEqual(before.items);
  expect(after.snacks.items.some((id) => FOODS[id!]!.level === 4)).toBe(true);
  expect(Date.parse(after.renewsAt) - game.clock.now.getTime()).toBe(10 * 3_600_000);
}));

test("what is bought leaves an empty place until the next selection, even once sold back", () => withSchema(async (pool) => {
  const { zoe, shop, done, refused, progress, game } = await richGuest(pool);
  const { items } = await shop();
  const left = [null, ...items.slice(1)];
  expect((await done("buy", { item: items[0]! })).shop.items).toEqual(left);
  await zoe.send("POST", "/api/jobs", { job: (await progress()).jobs[0]!.job, hours: 1 });
  await done("sell", { item: items[0]! });
  expect((await shop()).items).toEqual(left);
  await refused("buy", { item: items[0]! }, "not_for_sale");
  game.wait(1);
  expect((await shop()).items).not.toContain(null);
}));

test("an item is paid once and worn at once, instead of the one in its place", () => withSchema(async (pool) => {
  const { give, done, refused, ledger, outfit } = await richGuest(pool);
  await give("chainmail", true);
  await give("flippers", true);
  await pool.query("UPDATE players SET shop_until = '2027-02-01', shop_items = ARRAY['bin-bag', 'paper-hat']");
  const answer = await done("buy", { item: "bin-bag" });
  expect(answer.progress).toMatchObject({ coins: 10_000 - priceOf("bin-bag"), talent: talentWith("bin-bag", "flippers") });
  expect(Object.fromEntries(answer.shop.owned.map(({ item, worn }) => [item, worn]))).toEqual({ "chainmail": false, "flippers": true, "bin-bag": true });
  expect(await outfit()).toEqual({ shirt: "bin-bag", boots: "flippers" });
  await refused("buy", { item: "bin-bag" }, "already_owned");
  await ledger();
}));

test("simultaneous purchases of the same item are paid once", () => withSchema(async (pool) => {
  const { shop, post, progress, ledger } = await richGuest(pool);
  const [item] = (await shop()).items as [string];
  const answers = await Promise.all([1, 2, 3].map(() => post("buy", { item })));
  expect(answers.map((answer) => answer.statusCode).toSorted()).toEqual([200, 409, 409]);
  expect((await progress()).coins).toBe(10_000 - priceOf(item));
  await ledger();
}));

test("what is not in the shop, too expensive, legendary or unknown is refused", () => withSchema(async (pool) => {
  const { shop, refused, progress } = await richGuest(pool, 101);
  const { items } = await shop();
  await refused("buy", { item: items[0]! }, "no_coins");
  const absent = Object.keys(ITEMS).find((id) => ITEMS[id]!.level === 1 && !items.includes(id))!;
  for (const item of [absent, "horned-helmet", "wire-halo", "no-such-item", "constructor"]) await refused("buy", { item }, "not_for_sale");
  await refused("sell", { item: items[0]! }, "not_owned");
  await refused("wear", { item: items[0]!, worn: true }, "not_owned");
  expect((await progress()).coins).toBe(101);
}));

test("talent and appearance follow what is worn, one item per slot", () => withSchema(async (pool) => {
  const { zoe, give, done, outfit, progress } = await richGuest(pool);
  for (const item of ["flippers", "rabbit-slippers", "bin-bag"]) await give(item);
  expect((await done("wear", { item: "rabbit-slippers", worn: true })).progress.talent).toBe(talentWith("rabbit-slippers"));
  const both = await done("wear", { item: "bin-bag", worn: true });
  expect(both.progress.talent).toBe(talentWith("rabbit-slippers", "bin-bag"));
  expect(both.progress.skills).toEqual(STARTING_SKILLS);
  const changed = await done("wear", { item: "flippers", worn: true });
  expect(changed.progress.talent).toBe(talentWith("flippers", "bin-bag"));
  expect(changed.shop.owned.filter(({ worn }) => worn).map(({ item }) => item).toSorted()).toEqual(["bin-bag", "flippers"]);
  expect(await outfit()).toEqual({ boots: "flippers", shirt: "bin-bag" } satisfies Partial<Record<Slot, string>>);
  // A restyled player keeps their clothes.
  expect((await zoe.send("PATCH", "/api/player", { look: LOOK })).json().outfit).toEqual({ boots: "flippers", shirt: "bin-bag" });
  expect((await done("wear", { item: "flippers", worn: false })).progress.talent).toBe(talentWith("bin-bag"));
  expect(await outfit()).toEqual({ shirt: "bin-bag" });
  expect((await progress()).talent).toBe(talentWith("bin-bag"));
}));

test("selling gives 30% back and undresses the player", () => withSchema(async (pool) => {
  const { give, done, outfit, ledger } = await richGuest(pool);
  await give("bin-bag", true);
  const sold = await done("sell", { item: "bin-bag" });
  expect(sold.progress).toMatchObject({ coins: 10_045, talent: 50 });
  expect(sold.shop.owned).toEqual([]);
  expect(await outfit()).toEqual({});
  await ledger();
}));

test("a legendary item can be worn, and sold for coins, never for stars", () => withSchema(async (pool) => {
  const { give, done, refused, outfit, ledger } = await richGuest(pool);
  await give("wire-halo");
  expect((await done("wear", { item: "wire-halo", worn: true })).progress.talent).toBe(talentWith("wire-halo"));
  const { stars } = (await pool.query("SELECT stars FROM players")).rows[0];
  const sold = await done("sell", { item: "wire-halo" });
  expect(sold.progress).toMatchObject({ coins: 10_075, stars, talent: 50 });
  expect(sold.shop.owned).toEqual([]);
  expect(await outfit()).toEqual({});
  await ledger();
  await refused("sell", { item: "wire-halo" }, "not_owned");
}));

test("a legendary item grows with its owner, wherever it shows, and its price with it", () => withSchema(async (pool) => {
  const { zoe, game, give, done, shop, outfit, progress } = await richGuest(pool);
  await give("wire-halo", true);
  await pool.query("UPDATE players SET popularity = $1, shop_until = '2027-02-01', shop_items = ARRAY['jet-boots', 'bin-bag']", [popularityNeeded(37)]);
  await zoe.send("POST", "/api/progress/collect");
  expect(await shop()).toMatchObject({ items: ["jet-boots+37", "bin-bag"], owned: [{ item: "wire-halo+37", worn: true }] });
  expect(await outfit()).toEqual({ head: "wire-halo+37" });
  const strong = talent(talentPoints(totalSkills(STARTING_SKILLS, { head: "wire-halo+37" }, "forward"), "forward"));
  expect((await progress()).talent).toBe(strong);
  const other = game.browser();
  await other.send("POST", "/api/player", player("Max"));
  expect((await other.send("GET", `/api/players/${encodeURIComponent("Zoé")}`)).json()).toMatchObject({ outfit: { head: "wire-halo+37" }, talent: strong });
  // A screen may still show the level of a moment ago.
  await done("wear", { item: "wire-halo+36", worn: false });
  expect(await outfit()).toEqual({});
  const price = resalePrice(itemOf("wire-halo+37")!);
  expect((await done("sell", { item: "wire-halo+37" })).progress.coins).toBe(10_000 + price);
}));

/** Puts everything on the menu, for long enough. */
const MENU = `UPDATE players SET snacks_until = '2027-02-01', snacks = ARRAY['${Object.keys(FOODS).join("','")}']`;

test("a dish gives its points for good, and the next one of its skill costs more", () => withSchema(async (pool) => {
  const { done, refused, ledger } = await richGuest(pool);
  await pool.query(MENU);
  const first = await done("eat", { food: "cold-chips" });
  expect(first.progress).toMatchObject({ coins: 9_940, skills: { shooting: 11 } });
  expect(first.progress.talent).toBeGreaterThan(50);
  expect(first.shop.eaten).toEqual({ shooting: 1 });
  expect(first.shop.snacks.items).toHaveLength(Object.keys(FOODS).length);
  expect(first.shop.snacks.items.filter((id) => id === null)).toHaveLength(1);
  await refused("eat", { food: "cold-chips" }, "not_for_sale");
  expect((await done("eat", { food: "volcano-curry" })).progress).toMatchObject({ coins: 9_940 - 138, skills: { shooting: 13 } });
  expect((await done("eat", { food: "shared-crisps" })).shop.eaten).toEqual({ shooting: 3, heading: 1 });
  await pool.query("UPDATE players SET snacks = ARRAY['stale-bread']");
  for (const food of ["cold-chips", "no-such-food", "constructor"]) await refused("eat", { food }, "not_for_sale");
  await ledger();
}));

test("a drink lasts 7 days and replaces the one of its kind, without changing the talent", () => withSchema(async (pool) => {
  const { game, shop, done, ledger } = await richGuest(pool);
  await pool.query(MENU);
  const drunk = await done("eat", { food: "triple-coffee" });
  expect(drunk.shop.drinks).toEqual([{ id: "triple-coffee", until: "2027-01-11T12:00:00.000Z" }]);
  expect(drunk.progress).toMatchObject({ coins: 9_900, talent: 50 });
  game.wait(0.25);
  await done("eat", { food: "turbo-syrup" });
  const { drinks } = (await done("eat", { food: "hose-water" })).shop;
  expect(drinks.toSorted((a, b) => a.id.localeCompare(b.id))).toEqual([
    { id: "hose-water", until: "2027-01-11T18:00:00.000Z" }, { id: "turbo-syrup", until: "2027-01-11T18:00:00.000Z" },
  ]);
  game.wait(6.9);
  expect((await shop()).drinks).toHaveLength(2);
  game.wait(0.1);
  expect((await shop()).drinks).toEqual([]);
  await ledger();
}));

test("drinks raise the pay of jobs, and shorten jobs and trainings", () => withSchema(async (pool) => {
  const { zoe, done, progress } = await richGuest(pool);
  await pool.query(MENU);
  const before = (await progress()).jobs[0]!;
  const paid = (await done("eat", { food: "golden-smoothie" })).progress.jobs[0]!;
  expect(paid).toEqual({ job: before.job, coinsPerHour: Math.round(before.coinsPerHour * 1.5) });
  expect((await done("eat", { food: "tornado-shake" })).progress.speed).toBe(0.3);
  await zoe.send("POST", "/api/jobs", { job: paid.job, hours: 10 });
  const { activity } = await progress();
  expect(activity).toMatchObject({ coins: 10 * paid.coinsPerHour });
  expect(Date.parse(activity!.endsAt) - Date.parse(activity!.startedAt)).toBe(7 * 3_600_000);
}));

test("the snack bar changes every ten hours, or for a star, without touching the shop", () => withSchema(async (pool) => {
  const { game, shop, done } = await richGuest(pool);
  await pool.query(USED);
  const first = await shop();
  expect(first.snacks.items).toHaveLength(8);
  expect((await shop()).snacks).toEqual(first.snacks);
  await pool.query("UPDATE players SET stars = 1");
  const answer = await done("renew", { counter: "snacks" });
  expect(answer.progress.stars).toBe(0);
  expect(answer.shop.items).toEqual(first.items);
  expect(answer.shop.snacks.items).not.toEqual(first.snacks.items);
  expect(Date.parse(answer.shop.snacks.renewsAt) - game.clock.now.getTime()).toBe(10 * 3_600_000);
  expect(await shop()).toEqual(answer.shop);
}));

test("an item or a food that left the game is ignored", () => withSchema(async (pool) => {
  const { give, shop, outfit, done, refused, post } = await richGuest(pool);
  await give("gone", true);
  // Saves what is on sale.
  await post("eat", { food: (await shop()).snacks.items[0]! });
  await pool.query(`UPDATE players SET drinks = '{"match": {"id": "gone", "until": "2027-02-01T00:00:00Z"}}', shop_items = ARRAY['gone'] || shop_items[2:], snacks = ARRAY['gone'] || snacks[2:]`);
  const { items, snacks, ...rest } = await shop();
  expect(rest).toMatchObject({ owned: [], drinks: [] });
  expect([items.length, snacks.items.length]).toEqual([7, 7]);
  expect(await outfit()).toEqual({});
  await refused("sell", { item: "gone" }, "not_owned");
  expect((await done("eat", { food: snacks.items[0]! })).shop.snacks.items).toEqual([null, ...snacks.items.slice(1)]);
}));

test("changing clothes and shopping are allowed during an activity, and leave the gains of a finished one waiting", () => withSchema(async (pool) => {
  const { game, zoe, give, done } = await richGuest(pool);
  await give("bin-bag");
  await train(pool, zoe, "shooting");
  expect((await done("wear", { item: "bin-bag", worn: true })).progress.activity).toMatchObject({ kind: "training" });
  game.wait(1 / 24);
  expect((await done("wear", { item: "bin-bag", worn: false })).progress).toMatchObject({ reward: null, activity: { gains: { kind: "training", skill: "shooting", points: 5 } } });
}));

test("the shop needs a session", () => withSchema(async (pool) => {
  const visitor = (await startGame(pool)).browser();
  for (const answer of [await visitor.send("GET", "/api/shop"), await visitor.send("POST", "/api/shop/buy", { item: "bin-bag" })]) {
    expect([answer.statusCode, answer.json()]).toEqual([401, { error: "no_session" }]);
  }
}));

test("a legendary item of the shop is paid in stars, and only once", () => withSchema(async (pool) => {
  const { shop, post, refused } = await richGuest(pool);
  const item = "wire-halo";
  await pool.query("UPDATE players SET popularity = 1100, stars = 20, shop_until = '2027-02-01', shop_items = ARRAY['bin-bag']");
  await refused("buy", { item }, "not_for_sale");
  await pool.query("UPDATE players SET stars = 7, shop_items = ARRAY['bin-bag', 'wire-halo']");
  await refused("buy", { item }, "no_stars");
  await pool.query("UPDATE players SET stars = 20");
  const answers = await Promise.all([post("buy", { item }), post("buy", { item })]);
  expect(answers.map(({ statusCode }) => statusCode).toSorted()).toEqual([200, 409]);
  expect((await pool.query("SELECT coins, stars FROM players")).rows).toEqual([{ coins: 10_000, stars: 12 }]);
  expect((await pool.query("SELECT amount FROM ledger WHERE currency = 'stars'")).rows).toEqual([{ amount: -8 }]);
  expect(await shop()).toMatchObject({ items: ["bin-bag", null], owned: [{ item: "wire-halo+10", worn: true }] });
  await refused("buy", { item }, "already_owned");
  await refused("buy", { item: "wire-halo+10" }, "already_owned");
}));
