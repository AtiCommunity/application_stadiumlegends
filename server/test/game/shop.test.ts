import { expect, test } from "vitest";
import { FOODS, type Dish, type Drink } from "../../src/content/foods.ts";
import { ITEMS } from "../../src/content/items.ts";
import { dishPoints, drawSnacks, drinkBonus, foodOf, foodPrice, foodsAt } from "../../src/game/food.ts";
import { itemOf, itemPrice, resalePrice } from "../../src/game/gear.ts";
import { createRandom } from "../../src/game/random.ts";
import { drawShop, findAtWork, renewalAfter } from "../../src/game/shop.ts";

const draw = (seed: string, level: number, owned: string[] = []) => drawShop(createRandom(seed), { level, owned });
const beginners = Object.keys(ITEMS).filter((id) => ITEMS[id]!.level === 1);

test("eight different items that the player may buy, the same for the same draw", () => {
  for (const level of [1, 3, 10]) {
    for (let day = 1; day <= 30; day++) {
      const items = draw(`${day}`, level);
      expect(new Set(items).size).toBe(8);
      for (const id of items) {
        expect(ITEMS[id]!.level).toBeLessThanOrEqual(level);
      }
      expect(draw(`${day}`, level)).toEqual(items);
    }
  }
  expect(draw("1", 1)).not.toEqual(draw("2", 1));
});

test("about one selection in seven has a legendary item among the others, of the player's level", () => {
  const rare = (items: string[]) => items.filter((id) => ITEMS[id]!.rarity === "legendary");
  const draws = Array.from({ length: 2000 }, (_, index) => draw(`${index}`, 5));
  const lucky = draws.filter((items) => rare(items).length > 0);
  expect(lucky.length / draws.length).toBeGreaterThan(0.12);
  expect(lucky.length / draws.length).toBeLessThan(0.18);
  for (const items of lucky) expect([items.length, rare(items).length]).toEqual([8, 1]);
  // Anywhere on the shelves, and every one that the player may buy.
  expect(new Set(lucky.map((items) => items.indexOf(rare(items)[0]!))).size).toBe(8);
  const known = Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary" && ITEMS[id]!.level <= 5);
  expect([...new Set(lucky.flatMap(rare))].toSorted()).toEqual(known.toSorted());
  const without = (lists: string[][]) => lists.every((items) => rare(items).length === 0);
  expect(without(draws.map((_, index) => draw(`${index}`, 5, known)))).toBe(true);
  expect(without(draws.map((_, index) => drawShop(createRandom(`${index}`), { level: 5, owned: [], seen: known })))).toBe(true);
});

test("what is already owned is not offered, and the shop shrinks when nearly everything is", () => {
  expect(draw("day", 1, beginners.slice(0, 8)).toSorted()).toEqual(beginners.slice(8).toSorted());
  expect(draw("day", 1, beginners.slice(0, 11))).toHaveLength(3);
  expect(draw("day", 1, beginners)).toEqual([]);
});

test("a famous player is not offered the beginners' rags", () => {
  for (let day = 1; day <= 30; day++) for (const id of draw(`${day}`, 10)) if (ITEMS[id]!.rarity !== "legendary") expect(ITEMS[id]!.level).toBeGreaterThanOrEqual(6);
});

test("resale gives 30% of the price, rounded down; a legendary item brings as much as a plain one of its level", () => {
  for (const item of Object.values(ITEMS)) expect(resalePrice(item)).toBe(Math.floor(itemPrice({ ...item, rarity: "plain" })! * 0.3));
  expect(resalePrice(ITEMS["bin-bag"]!)).toBe(45);
  expect(resalePrice(ITEMS["wire-halo"]!)).toBe(75);
});

test("a dish costs more with every point already bought in its skill, a better one gives two", () => {
  const chips = FOODS["cold-chips"] as Dish;
  const curry = FOODS["volcano-curry"] as Dish;
  expect([dishPoints(chips), dishPoints(curry)]).toEqual([1, 2]);
  expect([foodPrice(chips, "forward", {}), foodPrice(curry, "forward", {})]).toEqual([60, 120]);
  expect(foodPrice(chips, "forward", { shooting: 1 })).toBe(69);
  expect(foodPrice(chips, "forward", { heading: 9 })).toBe(60);
});

test("a better drink costs more and helps more", () => {
  for (const [plain, fancy] of [["boss-lemonade", "golden-smoothie"], ["turbo-syrup", "tornado-shake"]] as const) {
    expect(drinkBonus(FOODS[fancy] as Drink)).toBeGreaterThan(drinkBonus(FOODS[plain] as Drink));
    expect(foodPrice(FOODS[fancy]!, "forward", {})).toBeGreaterThan(foodPrice(FOODS[plain]!, "forward", {}));
  }
});

test("eight snacks of the player's level, others than those just seen while there are enough", () => {
  for (const level of [1, 4]) {
    const first = drawSnacks(createRandom(`${level}`), { level });
    expect(new Set(first).size).toBe(8);
    for (const id of first) expect(FOODS[id]!.level).toBeLessThanOrEqual(level);
    const second = drawSnacks(createRandom("again"), { level, seen: first });
    expect(new Set(second).size).toBe(8);
    // Twelve snacks at each level: four of the eight come back.
    expect(second.filter((id) => first.includes(id))).toHaveLength(4);
  }
});

test("from level 4, the better dishes and drinks take the place of the plain ones", () => {
  const offered = (level: number) => new Set(Array.from({ length: 50 }, (_, index) => drawSnacks(createRandom(`${index}`), { level })).flat());
  for (const id of ["cold-chips", "boss-lemonade", "turbo-syrup"]) expect([offered(3).has(id), offered(4).has(id)], id).toEqual([true, false]);
  for (const id of ["volcano-curry", "golden-smoothie", "tornado-shake"]) expect([offered(3).has(id), offered(4).has(id)], id).toEqual([false, true]);
  // Nothing better replaces this one.
  expect(offered(10).has("hose-water")).toBe(true);
});

test("the shop changes every ten hours, at the same hours for a player who comes back late", () => {
  const until = new Date("2027-01-04T12:00:00Z");
  const after = (now: string) => renewalAfter(until, new Date(now)).toISOString();
  expect(after("2027-01-04T12:00:00Z")).toBe("2027-01-04T22:00:00.000Z");
  expect(after("2027-01-04T21:59:59Z")).toBe("2027-01-04T22:00:00.000Z");
  expect(after("2027-01-06T12:30:00Z")).toBe("2027-01-06T14:00:00.000Z");
});

test("other items than those just seen, as long as there are enough", () => {
  const seen = drawShop(createRandom("first"), { level: 10, owned: [] });
  const others = drawShop(createRandom("second"), { level: 10, owned: [], seen });
  expect(others).toHaveLength(8);
  expect(others.filter((item) => seen.includes(item))).toEqual([]);
  // Two are left out of ten: six come back.
  const few = [...seen, ...others.slice(0, 2)];
  const owned = Object.keys(ITEMS).filter((item) => !few.includes(item));
  const again = drawShop(createRandom("third"), { level: 10, owned, seen });
  expect(new Set(again).size).toBe(8);
  expect(again).toEqual(expect.arrayContaining(others.slice(0, 2)));
});

test("a job leaves something to wear about once in fifty hours, never legendary, owned or too good", () => {
  const find = (hours: number, level: number, without: string[] = []) => Array.from({ length: 5000 }, (_, index) => findAtWork(createRandom(`work${index}`), { level, hours, without })).filter((item) => item !== null);
  expect(find(1, 5).length / 5000).toBeCloseTo(0.02, 2);
  const won = find(10, 5);
  expect(won.length / 5000).toBeCloseTo(0.2, 1);
  expect(won.every((id) => ITEMS[id]!.level <= 5 && ITEMS[id]!.rarity !== "legendary")).toBe(true);
  const all = [...new Set(won)];
  expect(new Set(find(10, 5, all.slice(1)))).toEqual(new Set(all.slice(0, 1)));
  expect(find(10, 5, all)).toEqual([]);
});

test("the shop keeps getting better with popularity", () => {
  for (const level of [12, 25, 60]) for (let day = 1; day <= 10; day++) {
    const levels = draw(`${day}`, level).map((id) => itemOf(id)!).filter(({ rarity }) => rarity !== "legendary").map((item) => item.level);
    expect(Math.min(...levels), `level ${level}`).toBeGreaterThan(level - 6);
  }
});

test("above level 10 the dishes come back better too, and the drinks stay as they are", () => {
  for (const id of ["cold-chips+0", "gone+1", "triple-coffee+1"]) expect(foodOf(id), id).toBeNull();
  expect(foodOf("volcano-curry+2")).toEqual({ ...FOODS["volcano-curry"], level: 24 });
  const points = (level: number) => Math.max(...foodsAt(level).flatMap(([, food]) => (food.kind === "dish" ? [dishPoints(food)] : [])));
  expect([4, 10, 14, 24, 34, 104].map(points)).toEqual([2, 2, 5, 14, 29, 270]);
  for (const level of [4, 11, 14, 37]) {
    // One dish for each trait, never two versions of the same.
    const dishes = foodsAt(level).flatMap(([id, food]) => (food.kind === "dish" ? [[id, food.trait] as const] : []));
    expect(new Set(dishes.map(([, trait]) => trait)).size).toBe(5);
    expect(dishes).toHaveLength(5);
    for (const [id] of dishes) expect(foodOf(id)).not.toBeNull();
  }
});

test("a better dish stays within reach of a player who ate many, and still gets dearer each time", () => {
  const curry = foodOf("volcano-curry+2")!;
  const price = (eaten: number, food = curry) => foodPrice(food, "forward", { shooting: eaten });
  expect(price(14)).toBeGreaterThan(price(0));
  expect(price(40)).toBeLessThan(price(40, FOODS["volcano-curry"]!));
});
